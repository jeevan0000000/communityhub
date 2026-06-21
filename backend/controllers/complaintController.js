// backend/controllers/complaintController.js
// ─────────────────────────────────────────────────────────────────────────────
// Handles all complaint-related API logic.
// CHANGES FROM ORIGINAL:
//   - Imported the three AI functions from aiService.js
//   - createComplaint: removed category/priority from req.body destructuring
//   - createComplaint: calls AI before saving, passes AI results to Complaint.create()
//   - All other functions (getComplaints, updateComplaint, getComplaintStats) unchanged
// ─────────────────────────────────────────────────────────────────────────────

const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const User = require('../models/User');

// Import the three AI functions from our new utility file.
// If aiService.js is missing or has an error, this line will throw on startup —
// which is intentional so you catch configuration issues early.
const { categorizeComplaint, assignPriority, summarizeComplaint } = require('../utils/aiService');


// ─────────────────────────────────────────────────────────────────────────────
// @route   POST /api/complaints
// @access  Resident only
// @desc    Create a new complaint with AI-assigned category, priority, summary
// ─────────────────────────────────────────────────────────────────────────────
exports.createComplaint = async (req, res) => {

  // Extract only title and description from the request body.
  // We intentionally do NOT extract category or priority here anymore —
  // those are now determined by AI, not sent by the frontend.
  const { title, description } = req.body;

  // Get the Socket.IO instance attached to the Express app in server.js
  const io = req.app.get('io');

  try {

    // Basic validation — both fields are required
    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required'
      });
    }

    // ── STEP 1: CALL AI ──────────────────────────────────────────────────────
    //
    // We call all three AI functions simultaneously using Promise.all().
    //
    // Why Promise.all() instead of three separate await calls?
    //   - Three separate awaits: each waits for the previous to finish
    //     Total time ≈ 500ms + 500ms + 500ms = ~1500ms
    //   - Promise.all(): all three run at the same time
    //     Total time ≈ max(500ms, 500ms, 500ms) = ~500ms
    //
    // Array destructuring assigns results in the same order as the array:
    //   aiCategory = result of categorizeComplaint(...)
    //   aiPriority = result of assignPriority(...)
    //   aiSummary  = result of summarizeComplaint(...)
    //
    // Each function handles its own errors internally and returns a safe
    // default value, so we never need a try/catch around them individually.

    const [aiCategory, aiPriority, aiSummary] = await Promise.all([
      categorizeComplaint(title, description),
      assignPriority(title, description),
      summarizeComplaint(title, description)
    ]);

    // Log AI results to the terminal during development so you can verify them
    console.log(`🤖 AI Category: ${aiCategory} | AI Priority: ${aiPriority}`);
    console.log(`🤖 AI Summary: ${aiSummary}`);

    // ── STEP 2: SAVE TO DATABASE ─────────────────────────────────────────────
    //
    // We pass the AI results to Complaint.create() in two ways:
    //   1. As the main 'category' and 'priority' fields (used by existing queries)
    //   2. As the dedicated 'aiCategory', 'aiPriority', 'aiSummary' fields
    //      (used by the admin dashboard to show AI-specific data)
    //
    // This dual storage means:
    //   - Existing admin complaint filters (filter by status, category) still work
    //   - The admin dashboard can also display "AI Category" and "AI Priority" labels
    //   - You can compare AI assignment vs any future manual override

    const complaint = await Complaint.create({
      title,
      description,
      raisedBy: req.user._id,

      // Main fields — set to AI results
      category: aiCategory,
      priority: aiPriority,

      // AI-specific fields — stored separately for the admin dashboard
      aiCategory: aiCategory,
      aiPriority: aiPriority,
      aiSummary: aiSummary,
    });

    // ── STEP 3: NOTIFY ADMINS ────────────────────────────────────────────────
    //
    // This block is identical to the original code.
    // We find all active admin users and:
    //   1. Create a persistent Notification document in MongoDB for each admin
    //   2. Emit a real-time Socket.IO event to each admin's browser tab
    //
    // The notification message now includes the AI category and priority
    // so admins see this info even in the notification dropdown.

    const admins = await User.find({ role: 'admin', isActive: true });

    for (const admin of admins) {
      // Create a persistent notification stored in the database
      await Notification.create({
        recipient: admin._id,
        type: 'complaint',
        title: 'New Complaint Filed',
        // Include AI results in the notification message for context
        message: `${req.user.name} filed: "${title}" [AI: ${aiCategory}, ${aiPriority} priority]`,
        data: { complaintId: complaint._id }
      });

      // Emit real-time event to admin's browser if they are currently online
      // 'new_complaint' is the event name listened for in admin-dashboard.html
      io.to(admin._id.toString()).emit('new_complaint', { complaint });
    }

    // Return the complete saved complaint to the frontend
    res.status(201).json({ success: true, complaint });

  } catch (err) {
    // Log the full error for server-side debugging
    console.error('createComplaint error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/complaints
// @access  All authenticated roles
// @desc    Get complaints (residents see only their own, admin sees all)
// UNCHANGED from original
// ─────────────────────────────────────────────────────────────────────────────
exports.getComplaints = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;

    // Build the database query filter
    let filter = {};

    // Residents only see their own complaints
    // Admin and security see all complaints
    if (req.user.role === 'resident') {
      filter.raisedBy = req.user._id;
    }

    // Optional: filter by complaint status
    if (status) {
      filter.status = status;
    }

    // Fetch complaints with pagination
    // populate('raisedBy', 'name flatNumber') replaces the ObjectId with the
    // actual user document's name and flatNumber fields
    const complaints = await Complaint.find(filter)
      .populate('raisedBy', 'name flatNumber')
      .sort('-createdAt')           // newest first
      .skip((page - 1) * limit)    // skip previous pages
      .limit(Number(limit));        // maximum results per page

    // Count total for pagination metadata
    const total = await Complaint.countDocuments(filter);

    res.json({ success: true, complaints, total });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @route   PATCH /api/complaints/:id
// @access  Admin only
// @desc    Admin updates complaint status, assigns to someone, adds notes
// UNCHANGED from original
// ─────────────────────────────────────────────────────────────────────────────
exports.updateComplaint = async (req, res) => {
  const { status, assignedTo, adminNotes } = req.body;
  const io = req.app.get('io');

  try {
    // Find the complaint and populate raisedBy so we can notify the resident
    const complaint = await Complaint.findById(req.params.id)
      .populate('raisedBy', 'name');

    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    // Apply updates if the fields were provided in the request
    if (status) complaint.status = status;
    if (assignedTo) complaint.assignedTo = assignedTo;
    if (adminNotes) complaint.adminNotes = adminNotes;

    // Set the resolved timestamp when status changes to 'resolved'
    if (status === 'resolved') {
      complaint.resolvedAt = new Date();
    }

    // Append an entry to the updates history array
    // This creates an audit trail of all changes made to the complaint
    complaint.updates.push({
      message: adminNotes || `Status changed to ${status}`,
      by: req.user._id,
      status: status
    });

    await complaint.save();

    // Notify the resident about their complaint update
    if (complaint.raisedBy) {
      await Notification.create({
        recipient: complaint.raisedBy._id,
        type: 'complaint',
        title: 'Complaint Update',
        message: `Your complaint "${complaint.title}" is now ${status}`,
        data: { complaintId: complaint._id }
      });

      // Real-time notification to resident's browser if they are online
      io.to(complaint.raisedBy._id.toString()).emit('complaint_update', { complaint });
    }

    res.json({ success: true, complaint });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


// ─────────────────────────────────────────────────────────────────────────────
// @route   GET /api/complaints/stats
// @access  All authenticated roles
// @desc    Count complaints by status for dashboard stat cards
// UNCHANGED from original
// ─────────────────────────────────────────────────────────────────────────────
exports.getComplaintStats = async (req, res) => {
  try {
    // Residents only see stats for their own complaints
    const filter = req.user.role === 'resident'
      ? { raisedBy: req.user._id }
      : {};

    // Run four count queries simultaneously for efficiency
    const [open, assigned, in_progress, resolved] = await Promise.all([
      Complaint.countDocuments({ ...filter, status: 'open' }),
      Complaint.countDocuments({ ...filter, status: 'assigned' }),
      Complaint.countDocuments({ ...filter, status: 'in_progress' }),
      Complaint.countDocuments({ ...filter, status: 'resolved' })
    ]);

    res.json({
      success: true,
      open,
      assigned,
      in_progress,
      resolved,
      total: open + assigned + in_progress + resolved
    });

  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
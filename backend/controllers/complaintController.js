const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const User = require('../models/User');

// @desc   Raise complaint (Resident)
exports.createComplaint = async (req, res) => {
  const { title, category, description, priority } = req.body;
  const io = req.app.get('io');
  try {
    const complaint = await Complaint.create({
      title, category, description,
      priority: priority || 'medium',
      raisedBy: req.user._id
    });

    // Notify admins
    const admins = await User.find({ role: 'admin', isActive: true });
    for (const admin of admins) {
      await Notification.create({
        recipient: admin._id, type: 'complaint',
        title: 'New Complaint Filed',
        message: `${req.user.name} filed: ${title}`,
        data: { complaintId: complaint._id }
      });
      io.to(admin._id.toString()).emit('new_complaint', { complaint });
    }

    res.status(201).json({ success: true, complaint });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get complaints
exports.getComplaints = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    let filter = {};
    if (req.user.role === 'resident') filter.raisedBy = req.user._id;
    if (status) filter.status = status;

    const complaints = await Complaint.find(filter)
      .populate('raisedBy', 'name flatNumber')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Complaint.countDocuments(filter);
    res.json({ success: true, complaints, total });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Update complaint (Admin)
exports.updateComplaint = async (req, res) => {
  const { status, assignedTo, adminNotes } = req.body;
  const io = req.app.get('io');
  try {
    const complaint = await Complaint.findById(req.params.id).populate('raisedBy', 'name');
    if (!complaint) return res.status(404).json({ success: false, message: 'Not found' });

    if (status) complaint.status = status;
    if (assignedTo) complaint.assignedTo = assignedTo;
    if (adminNotes) complaint.adminNotes = adminNotes;
    if (status === 'resolved') complaint.resolvedAt = new Date();

    complaint.updates.push({ message: adminNotes || `Status changed to ${status}`, by: req.user._id, status });
    await complaint.save();

    // Notify resident
    if (complaint.raisedBy) {
      await Notification.create({
        recipient: complaint.raisedBy._id, type: 'complaint',
        title: 'Complaint Update',
        message: `Your complaint "${complaint.title}" is now ${status}`,
        data: { complaintId: complaint._id }
      });
      io.to(complaint.raisedBy._id.toString()).emit('complaint_update', { complaint });
    }

    res.json({ success: true, complaint });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Stats
exports.getComplaintStats = async (req, res) => {
  try {
    const filter = req.user.role === 'resident' ? { raisedBy: req.user._id } : {};
    const [open, assigned, in_progress, resolved] = await Promise.all([
      Complaint.countDocuments({ ...filter, status: 'open' }),
      Complaint.countDocuments({ ...filter, status: 'assigned' }),
      Complaint.countDocuments({ ...filter, status: 'in_progress' }),
      Complaint.countDocuments({ ...filter, status: 'resolved' })
    ]);
    res.json({ success: true, open, assigned, in_progress, resolved, total: open + assigned + in_progress + resolved });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

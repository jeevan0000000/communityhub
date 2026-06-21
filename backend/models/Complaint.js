// backend/models/Complaint.js
// ─────────────────────────────────────────────────────────────────────────────
// Mongoose schema for community complaints.
// CHANGES FROM ORIGINAL:
//   - category: removed 'required: true' — now set by AI, not the resident
//   - priority: already had no required, default unchanged
//   - Added aiCategory field: stores AI-assigned category
//   - Added aiPriority field:  stores AI-assigned priority
//   - Added aiSummary field:   stores AI-generated one-sentence summary
// ─────────────────────────────────────────────────────────────────────────────

const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({

  // The complaint title — short description entered by resident
  title: {
    type: String,
    required: true,
    trim: true
  },

  // Category is now assigned by AI in the controller before saving.
  // 'required' removed because the frontend no longer sends this field.
  // 'default: other' ensures old complaints without AI still have a valid value.
  category: {
    type: String,
    enum: ['plumbing', 'electrical', 'security', 'cleanliness', 'noise', 'parking', 'other'],
    default: 'other'
  },

  // The full complaint text entered by the resident
  description: {
    type: String,
    required: true
  },

  // Reference to the User document of the resident who filed this complaint
  raisedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Workflow status — admin moves this through the stages
  status: {
    type: String,
    enum: ['open', 'assigned', 'in_progress', 'resolved'],
    default: 'open'
  },

  // Free text field — admin can write who is handling this complaint
  assignedTo: {
    type: String
  },

  // Priority is now assigned by AI in the controller before saving.
  // Resident no longer picks this. Default 'medium' as safe fallback.
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },

  // Set by the controller when status changes to 'resolved'
  resolvedAt: {
    type: Date
  },

  // Notes added by admin visible to the resident
  adminNotes: {
    type: String
  },

  // ── AI FIELDS ─────────────────────────────────────────────────────────────
  // These three fields store the results of the Gemini AI analysis.
  // They are populated in complaintController.js before Complaint.create() is called.
  // All default to null so that old complaints (before AI was added) are still valid.

  // AI-assigned category — one of the same enum values as 'category'
  // We store this separately from 'category' so you can see both if needed
  aiCategory: {
    type: String,
    enum: ['plumbing', 'electrical', 'security', 'cleanliness', 'noise', 'parking', 'other', null],
    default: null
  },

  // AI-assigned priority — one of the same enum values as 'priority'
  aiPriority: {
    type: String,
    enum: ['low', 'medium', 'high', null],
    default: null
  },

  // AI-generated one-sentence summary of the complaint
  // Free text — no enum constraint, just a plain string
  aiSummary: {
    type: String,
    default: null
  },
  // ── END AI FIELDS ──────────────────────────────────────────────────────────

  // Array of status update events — each entry records who changed what and when
  updates: [
    {
      message: String,
      by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      status: String,
      at: {
        type: Date,
        default: Date.now
      }
    }
  ]

}, { timestamps: true });
// timestamps: true automatically adds createdAt and updatedAt fields

module.exports = mongoose.model('Complaint', complaintSchema);
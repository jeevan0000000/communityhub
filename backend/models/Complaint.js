const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  category: { type: String, required: true, enum: ['plumbing', 'electrical', 'security', 'cleanliness', 'noise', 'parking', 'other'] },
  description: { type: String, required: true },
  raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['open', 'assigned', 'in_progress', 'resolved'], default: 'open' },
  assignedTo: { type: String },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
  resolvedAt: { type: Date },
  adminNotes: { type: String },
  updates: [{
    message: String,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: String,
    at: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Complaint', complaintSchema);

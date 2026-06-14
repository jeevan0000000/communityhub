const mongoose = require('mongoose');

const visitorSchema = new mongoose.Schema({
  visitorName: { type: String, required: true, trim: true },
  phone: { type: String, required: true },
  purpose: { type: String, required: true },
  flatNumber: { type: String, required: true },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // security
  residentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  entryTime: { type: Date },
  exitTime: { type: Date },
  decisionTime: { type: Date },
  decisionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  auditLog: [{
    action: String,
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    at: { type: Date, default: Date.now },
    note: String
  }]
}, { timestamps: true });

module.exports = mongoose.model('Visitor', visitorSchema);

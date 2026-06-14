const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  resident: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  month: { type: String, required: true }, // "2024-01"
  year: { type: Number, required: true },
  amount: { type: Number, required: true, default: 2500 },
  status: { type: String, enum: ['pending', 'paid'], default: 'pending' },
  paidAt: { type: Date },
  receiptId: { type: String },
  description: { type: String, default: 'Monthly Maintenance Fee' },
  breakdown: {
    maintenance: { type: Number, default: 1500 },
    water: { type: Number, default: 500 },
    electricity: { type: Number, default: 300 },
    security: { type: Number, default: 200 }
  }
}, { timestamps: true });

// Generate receipt ID before save
paymentSchema.pre('save', function (next) {
  if (this.status === 'paid' && !this.receiptId) {
    this.receiptId = 'RCP-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
    this.paidAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Payment', paymentSchema);

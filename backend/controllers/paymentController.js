const Payment = require('../models/Payment');
const User = require('../models/User');

// @desc   Get current month bill
exports.getCurrentBill = async (req, res) => {
  try {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    let payment = await Payment.findOne({ resident: req.user._id, month });
    if (!payment) {
      // Auto-create pending bill
      payment = await Payment.create({
        resident: req.user._id, month,
        year: now.getFullYear(), amount: 2500, status: 'pending'
      });
    }
    res.json({ success: true, payment });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Pay bill (simulate)
exports.payBill = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) return res.status(404).json({ success: false, message: 'Bill not found' });
    if (payment.resident.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Not your bill' });
    if (payment.status === 'paid') return res.status(400).json({ success: false, message: 'Already paid' });

    payment.status = 'paid';
    await payment.save(); // receiptId auto-generated

    res.json({ success: true, payment, message: 'Payment successful!' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Payment history (resident)
exports.getPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({ resident: req.user._id }).sort('-createdAt').limit(12);
    res.json({ success: true, payments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Admin: Get all payments summary
exports.getAdminPayments = async (req, res) => {
  try {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const residents = await User.find({ role: 'resident', isVerified: true }).select('name flatNumber apartmentId');
    const payments = await Payment.find({ month }).populate('resident', 'name flatNumber');

    const paidIds = payments.filter(p => p.status === 'paid').map(p => p.resident._id.toString());
    const pendingResidents = residents.filter(r => !paidIds.includes(r._id.toString()));
    const paidPayments = payments.filter(p => p.status === 'paid');

    const monthlyRevenue = paidPayments.reduce((sum, p) => sum + p.amount, 0);

    res.json({ success: true, month, paidPayments, pendingResidents, monthlyRevenue, totalResidents: residents.length });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Admin: Generate bills for all residents
exports.generateMonthlyBills = async (req, res) => {
  try {
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const residents = await User.find({ role: 'resident', isVerified: true });

    let created = 0;
    for (const r of residents) {
      const existing = await Payment.findOne({ resident: r._id, month });
      if (!existing) {
        await Payment.create({ resident: r._id, month, year: now.getFullYear(), amount: 2500 });
        created++;
      }
    }
    res.json({ success: true, message: `Generated ${created} new bills for ${month}`, total: residents.length, created });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

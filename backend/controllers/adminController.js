const User = require('../models/User');
const Visitor = require('../models/Visitor');
const Complaint = require('../models/Complaint');
const Payment = require('../models/Payment');

// @desc   Dashboard stats
exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const [totalResidents, todayVisitors, openComplaints, paidPayments] = await Promise.all([
      User.countDocuments({ role: 'resident', isVerified: true }),
      Visitor.countDocuments({ createdAt: { $gte: today } }),
      Complaint.countDocuments({ status: { $in: ['open', 'assigned', 'in_progress'] } }),
      Payment.find({ month, status: 'paid' })
    ]);

    const monthlyRevenue = paidPayments.reduce((s, p) => s + p.amount, 0);

    // Monthly visitor trend (last 7 days)
    const visitorTrend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0);
      const end = new Date(d); end.setHours(23, 59, 59, 999);
      const count = await Visitor.countDocuments({ createdAt: { $gte: d, $lte: end } });
      visitorTrend.push({ date: d.toLocaleDateString('en', { weekday: 'short' }), count });
    }

    // Complaint by category
    const complaintByCategory = await Complaint.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } }
    ]);

    res.json({ success: true, stats: { totalResidents, todayVisitors, openComplaints, monthlyRevenue }, visitorTrend, complaintByCategory });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get all residents
exports.getResidents = async (req, res) => {
  try {
    const residents = await User.find({ role: 'resident' }).select('-password -otp').sort('-createdAt');
    res.json({ success: true, residents });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Toggle resident active status
exports.toggleResident = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'Not found' });
    user.isActive = !user.isActive;
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, isActive: user.isActive });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

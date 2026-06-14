const Visitor = require('../models/Visitor');
const User = require('../models/User');
const Notification = require('../models/Notification');

// Helper to emit socket event
const emitToUser = (io, userId, event, data) => {
  io.to(userId.toString()).emit(event, data);
};

// @desc   Add visitor (Security)
exports.addVisitor = async (req, res) => {
  const { visitorName, phone, purpose, flatNumber } = req.body;
  const io = req.app.get('io');
  try {
    // Find resident by flat number
    const resident = await User.findOne({ flatNumber, role: 'resident', isVerified: true });

    const visitor = await Visitor.create({
      visitorName, phone, purpose, flatNumber,
      addedBy: req.user._id,
      residentId: resident ? resident._id : null,
      entryTime: new Date(),
      auditLog: [{ action: 'created', by: req.user._id, note: 'Visitor added by security' }]
    });

    if (resident) {
      // Create notification
      const notification = await Notification.create({
        recipient: resident._id,
        type: 'visitor',
        title: 'Visitor at Gate',
        message: `${visitorName} is at the gate. Purpose: ${purpose}`,
        data: { visitorId: visitor._id },
        link: '/pages/resident-dashboard.html'
      });

      // Emit real-time notification
      emitToUser(io, resident._id, 'visitor_notification', {
        notification: notification,
        visitor: { _id: visitor._id, visitorName, phone, purpose, flatNumber }
      });
    }

    res.status(201).json({ success: true, visitor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Get visitor history (Security/Admin = all, Resident = own flat)
exports.getVisitors = async (req, res) => {
  try {
    const { status, date, flatNumber, page = 1, limit = 20 } = req.query;
    let filter = {};

    if (req.user.role === 'resident') {
      filter.flatNumber = req.user.flatNumber;
    } else {
      if (flatNumber) filter.flatNumber = flatNumber;
    }
    if (status) filter.status = status;
    if (date) {
      const start = new Date(date); start.setHours(0, 0, 0, 0);
      const end = new Date(date); end.setHours(23, 59, 59, 999);
      filter.createdAt = { $gte: start, $lte: end };
    }

    const visitors = await Visitor.find(filter)
      .populate('addedBy', 'name securityId')
      .populate('decisionBy', 'name')
      .sort('-createdAt')
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await Visitor.countDocuments(filter);
    res.json({ success: true, visitors, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Approve / Reject visitor (Resident)
exports.updateVisitorStatus = async (req, res) => {
  const { status } = req.body; // 'approved' | 'rejected'
  const io = req.app.get('io');
  try {
    const visitor = await Visitor.findById(req.params.id);
    if (!visitor) return res.status(404).json({ success: false, message: 'Visitor not found' });
    if (req.user.role === 'resident' && visitor.flatNumber !== req.user.flatNumber) {
      return res.status(403).json({ success: false, message: 'Not your visitor' });
    }

    visitor.status = status;
    visitor.decisionTime = new Date();
    visitor.decisionBy = req.user._id;
    visitor.auditLog.push({ action: status, by: req.user._id, note: `Visitor ${status} by resident` });
    await visitor.save();

    // Notify security
    const securityUsers = await User.find({ role: 'security', isActive: true });
    for (const sec of securityUsers) {
      emitToUser(io, sec._id, 'visitor_decision', { visitorId: visitor._id, status, visitorName: visitor.visitorName, flatNumber: visitor.flatNumber });
    }

    res.json({ success: true, visitor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc   Today's stats
exports.getTodayStats = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const filter = { createdAt: { $gte: today } };
    if (req.user.role === 'resident') filter.flatNumber = req.user.flatNumber;

    const [total, approved, rejected, pending] = await Promise.all([
      Visitor.countDocuments(filter),
      Visitor.countDocuments({ ...filter, status: 'approved' }),
      Visitor.countDocuments({ ...filter, status: 'rejected' }),
      Visitor.countDocuments({ ...filter, status: 'pending' })
    ]);
    res.json({ success: true, total, approved, rejected, pending });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

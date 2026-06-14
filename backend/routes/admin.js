const router = require('express').Router();
const { getDashboardStats, getResidents, toggleResident } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));
router.get('/stats', getDashboardStats);
router.get('/residents', getResidents);
router.patch('/residents/:id/toggle', toggleResident);

module.exports = router;

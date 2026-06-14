const router = require('express').Router();
const { addVisitor, getVisitors, updateVisitorStatus, getTodayStats } = require('../controllers/visitorController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/stats', getTodayStats);
router.get('/', getVisitors);
router.post('/', authorize('security'), addVisitor);
router.patch('/:id/status', authorize('resident', 'admin'), updateVisitorStatus);

module.exports = router;

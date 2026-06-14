const router = require('express').Router();
const { createComplaint, getComplaints, updateComplaint, getComplaintStats } = require('../controllers/complaintController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/stats', getComplaintStats);
router.get('/', getComplaints);
router.post('/', authorize('resident'), createComplaint);
router.patch('/:id', authorize('admin'), updateComplaint);

module.exports = router;

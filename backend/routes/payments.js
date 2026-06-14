const router = require('express').Router();
const { getCurrentBill, payBill, getPaymentHistory, getAdminPayments, generateMonthlyBills } = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/current', authorize('resident'), getCurrentBill);
router.post('/:id/pay', authorize('resident'), payBill);
router.get('/history', authorize('resident'), getPaymentHistory);
router.get('/admin', authorize('admin'), getAdminPayments);
router.post('/generate', authorize('admin'), generateMonthlyBills);

module.exports = router;

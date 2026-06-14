const router = require('express').Router();
const { sendOTP, registerResident, registerSecurity, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');

router.post('/send-otp', sendOTP);
router.post('/register/resident', registerResident);
router.post('/register/security', registerSecurity);
router.post('/login', login);
router.get('/me', protect, getMe);

module.exports = router;

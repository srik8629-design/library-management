const express = require('express');
const router = express.Router();
const {
  register, login, adminLogin,
  forgotPassword, resetPassword, getMe
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');

// Apply rate limiter to all auth routes
router.use(authLimiter);

router.post('/register', register);
router.post('/login', login);
router.post('/admin/login', adminLogin);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);
router.get('/me', protect, getMe);

module.exports = router;

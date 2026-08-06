const express = require('express');
const router = express.Router();
const {
  updateProfile, changePassword, uploadProfilePicture,
  updateReadingProgress, getWishlist, getFavorites
} = require('../controllers/profileController');
const { protect, studentOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.put('/', protect, updateProfile);
router.put('/password', protect, changePassword);
router.put('/picture', protect, upload.single('profilePicture'), uploadProfilePicture);
router.put('/reading-progress', protect, studentOnly, updateReadingProgress);
router.get('/wishlist', protect, studentOnly, getWishlist);
router.get('/favorites', protect, studentOnly, getFavorites);

module.exports = router;

const express = require('express');
const router = express.Router();
const {
  getBooks, getBook, addBook, updateBook, deleteBook,
  addReview, rateBook, toggleWishlist, toggleFavorite,
  getMostBorrowed, getRecentlyAdded
} = require('../controllers/bookController');
const { protect, adminOnly, studentOnly } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

// Public-ish routes (still need auth)
router.get('/most-borrowed', protect, getMostBorrowed);
router.get('/recently-added', protect, getRecentlyAdded);
router.get('/', protect, getBooks);
router.get('/:id', protect, getBook);

// Admin routes
router.post('/', protect, adminOnly, upload.single('coverImage'), addBook);
router.put('/:id', protect, adminOnly, upload.single('coverImage'), updateBook);
router.delete('/:id', protect, adminOnly, deleteBook);

// Student routes
router.post('/:id/review', protect, studentOnly, addReview);
router.post('/:id/rate', protect, studentOnly, rateBook);
router.post('/:id/wishlist', protect, studentOnly, toggleWishlist);
router.post('/:id/favorite', protect, studentOnly, toggleFavorite);

module.exports = router;

const express = require('express');
const router = express.Router();
const {
  borrowBook, returnBook, renewBook,
  getBorrowHistory, getFines, downloadReceipt, payFine
} = require('../controllers/borrowController');
const { protect, adminOnly, studentOnly } = require('../middleware/authMiddleware');

router.post('/', protect, studentOnly, borrowBook);
router.post('/return', protect, studentOnly, returnBook);
router.post('/renew/:id', protect, studentOnly, renewBook);
router.get('/history', protect, getBorrowHistory);
router.get('/fines', protect, getFines);
router.get('/receipt/:id', protect, downloadReceipt);
router.put('/fines/:id/pay', protect, adminOnly, payFine);

module.exports = router;

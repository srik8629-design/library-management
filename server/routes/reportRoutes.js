const express = require('express');
const router = express.Router();
const { getReport, exportReport } = require('../controllers/reportController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/export/:type', protect, adminOnly, exportReport);
router.get('/:type', protect, adminOnly, getReport);

module.exports = router;

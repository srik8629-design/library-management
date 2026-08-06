const express = require('express');
const router = express.Router();
const {
  getCategories, addCategory, updateCategory, deleteCategory
} = require('../controllers/categoryController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/', protect, getCategories);
router.post('/', protect, adminOnly, addCategory);
router.put('/:id', protect, adminOnly, updateCategory);
router.delete('/:id', protect, adminOnly, deleteCategory);

module.exports = router;

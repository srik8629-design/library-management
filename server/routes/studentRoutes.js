const express = require('express');
const router = express.Router();
const {
  getStudents, getStudent, updateStudent, deleteStudent
} = require('../controllers/studentController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.get('/', protect, adminOnly, getStudents);
router.get('/:id', protect, adminOnly, getStudent);
router.put('/:id', protect, adminOnly, updateStudent);
router.delete('/:id', protect, adminOnly, deleteStudent);

module.exports = router;

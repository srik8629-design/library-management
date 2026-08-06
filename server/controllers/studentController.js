const User = require('../models/User');
const Borrowing = require('../models/Borrowing');
const Fine = require('../models/Fine');

// @desc    Get all students
// @route   GET /api/students
// @access  Admin
const getStudents = async (req, res) => {
  try {
    const { search, page = 1, limit = 10, department } = req.query;
    const query = { role: 'student' };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { studentId: { $regex: search, $options: 'i' } }
      ];
    }

    if (department) {
      query.department = { $regex: department, $options: 'i' };
    }

    const total = await User.countDocuments(query);
    const students = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    // Get borrow and fine stats for each student
    const studentsWithStats = await Promise.all(
      students.map(async (student) => {
        const activeBorrows = await Borrowing.countDocuments({
          student: student._id,
          status: 'issued'
        });
        const totalBorrows = await Borrowing.countDocuments({ student: student._id });
        const pendingFines = await Fine.aggregate([
          { $match: { student: student._id, status: 'pending' } },
          { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        return {
          ...student.toObject(),
          activeBorrows,
          totalBorrows,
          pendingFines: pendingFines[0]?.total || 0
        };
      })
    );

    res.json({
      students: studentsWithStats,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single student
// @route   GET /api/students/:id
// @access  Admin
const getStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id).select('-password');
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Get student's borrow history
    const borrowings = await Borrowing.find({ student: student._id })
      .populate('book', 'title author coverImage')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get fine stats
    const fineStats = await Fine.aggregate([
      { $match: { student: student._id } },
      {
        $group: {
          _id: '$status',
          total: { $sum: '$amount' },
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      student,
      recentBorrowings: borrowings,
      fineStats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update student (admin)
// @route   PUT /api/students/:id
// @access  Admin
const updateStudent = async (req, res) => {
  try {
    const { name, email, phone, department, isActive } = req.body;

    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (name) student.name = name;
    if (email) student.email = email;
    if (phone !== undefined) student.phone = phone;
    if (department !== undefined) student.department = department;
    if (isActive !== undefined) student.isActive = isActive;

    await student.save();
    res.json(student);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete student
// @route   DELETE /api/students/:id
// @access  Admin
const deleteStudent = async (req, res) => {
  try {
    const student = await User.findById(req.params.id);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Check for active borrowings
    const activeBorrows = await Borrowing.countDocuments({
      student: student._id,
      status: 'issued'
    });

    if (activeBorrows > 0) {
      return res.status(400).json({
        message: 'Cannot delete student with active borrowings. Please ensure all books are returned.'
      });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ message: 'Student deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getStudents, getStudent, updateStudent, deleteStudent };

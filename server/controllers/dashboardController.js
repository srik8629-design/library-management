const Book = require('../models/Book');
const User = require('../models/User');
const Borrowing = require('../models/Borrowing');
const Return = require('../models/Return');
const Fine = require('../models/Fine');
const Category = require('../models/Category');

// @desc    Get admin dashboard stats
// @route   GET /api/dashboard/admin
// @access  Admin
const getAdminDashboard = async (req, res) => {
  try {
    // Basic counts
    const totalBooks = await Book.countDocuments();
    const booksAvailable = await Book.aggregate([
      { $group: { _id: null, total: { $sum: '$availableCopies' } } }
    ]);
    const booksBorrowed = await Borrowing.countDocuments({ status: 'issued' });
    const registeredStudents = await User.countDocuments({ role: 'student' });

    // Today's stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todaysBorrowings = await Borrowing.countDocuments({
      issueDate: { $gte: today, $lt: tomorrow }
    });

    const todaysReturns = await Return.countDocuments({
      returnDate: { $gte: today, $lt: tomorrow }
    });

    const overdueBooks = await Borrowing.countDocuments({
      status: 'issued',
      dueDate: { $lt: new Date() }
    });

    // Total fine collection
    const fineCollection = await Fine.aggregate([
      { $group: { _id: '$status', total: { $sum: '$amount' } } }
    ]);

    // Recent activities (last 10)
    const recentBorrowings = await Borrowing.find()
      .populate('book', 'title')
      .populate('student', 'name')
      .sort({ createdAt: -1 })
      .limit(10);

    // Books by category chart data
    const booksByCategory = await Book.aggregate([
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'categoryInfo'
        }
      },
      { $unwind: '$categoryInfo' },
      {
        $group: {
          _id: '$categoryInfo.name',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Monthly borrow count (last 12 months)
    const monthlyBorrows = await Borrowing.aggregate([
      {
        $match: {
          issueDate: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - 12))
          }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$issueDate' },
            month: { $month: '$issueDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Monthly returns (last 12 months)
    const monthlyReturns = await Return.aggregate([
      {
        $match: {
          returnDate: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - 12))
          }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$returnDate' },
            month: { $month: '$returnDate' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Monthly fine collection (last 12 months)
    const monthlyFines = await Fine.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - 12))
          }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          total: { $sum: '$amount' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Monthly student registrations (last 12 months)
    const monthlyRegistrations = await User.aggregate([
      {
        $match: {
          role: 'student',
          createdAt: {
            $gte: new Date(new Date().setMonth(new Date().getMonth() - 12))
          }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    res.json({
      stats: {
        totalBooks,
        booksAvailable: booksAvailable[0]?.total || 0,
        booksBorrowed,
        registeredStudents,
        todaysBorrowings,
        todaysReturns,
        overdueBooks,
        fineCollection: {
          total: fineCollection.reduce((acc, f) => acc + f.total, 0),
          paid: fineCollection.find(f => f._id === 'paid')?.total || 0,
          pending: fineCollection.find(f => f._id === 'pending')?.total || 0
        }
      },
      recentActivities: recentBorrowings,
      charts: {
        booksByCategory,
        monthlyBorrows,
        monthlyReturns,
        monthlyFines,
        monthlyRegistrations
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get student dashboard stats
// @route   GET /api/dashboard/student
// @access  Student
const getStudentDashboard = async (req, res) => {
  try {
    const studentId = req.user._id;

    // Current borrows
    const currentBorrows = await Borrowing.find({
      student: studentId,
      status: 'issued'
    })
      .populate('book', 'title author coverImage isbn')
      .sort({ dueDate: 1 });

    // Total books borrowed and returned
    const totalBorrowed = await Borrowing.countDocuments({ student: studentId });
    const totalReturned = await Borrowing.countDocuments({
      student: studentId,
      status: 'returned'
    });

    // Current fine
    const pendingFines = await Fine.aggregate([
      { $match: { student: studentId, status: 'pending' } },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    // Available books count
    const availableBooks = await Book.countDocuments({ status: 'Available' });

    // Recent borrow history
    const recentHistory = await Borrowing.find({ student: studentId })
      .populate('book', 'title author coverImage')
      .populate('fine')
      .sort({ createdAt: -1 })
      .limit(5);

    // Recommended books (based on categories of previously borrowed books)
    const borrowedBookIds = await Borrowing.find({ student: studentId })
      .distinct('book');
    const borrowedBooks = await Book.find({ _id: { $in: borrowedBookIds } });
    const borrowedCategories = [...new Set(borrowedBooks.map(b => b.category?.toString()).filter(Boolean))];

    let recommendedBooks = [];
    if (borrowedCategories.length > 0) {
      recommendedBooks = await Book.find({
        category: { $in: borrowedCategories },
        _id: { $nin: borrowedBookIds },
        status: 'Available'
      })
        .populate('category', 'name')
        .limit(6);
    }

    // If not enough recommendations, fill with popular books
    if (recommendedBooks.length < 6) {
      const additionalBooks = await Book.find({
        _id: { $nin: [...borrowedBookIds, ...recommendedBooks.map(b => b._id)] },
        status: 'Available'
      })
        .sort({ borrowCount: -1 })
        .populate('category', 'name')
        .limit(6 - recommendedBooks.length);
      recommendedBooks = [...recommendedBooks, ...additionalBooks];
    }

    // Wishlist
    const user = await User.findById(studentId).populate({
      path: 'wishlist',
      populate: { path: 'category', select: 'name' }
    });

    res.json({
      stats: {
        currentBorrows: currentBorrows.length,
        totalBorrowed,
        totalReturned,
        currentFine: pendingFines[0]?.total || 0,
        availableBooks
      },
      currentBorrows,
      recentHistory,
      recommendedBooks,
      wishlist: user.wishlist || []
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAdminDashboard, getStudentDashboard };

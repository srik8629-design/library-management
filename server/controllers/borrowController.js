const Borrowing = require('../models/Borrowing');
const Return = require('../models/Return');
const Book = require('../models/Book');
const Fine = require('../models/Fine');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { calculateFine, calculateDueDate } = require('../utils/fineCalculator');
const PDFDocument = require('pdfkit');

const MAX_BORROW_LIMIT = 5; // Maximum books a student can borrow at once
const MAX_RENEWALS = 2; // Maximum renewals allowed

// @desc    Borrow a book
// @route   POST /api/borrow
// @access  Student
const borrowBook = async (req, res) => {
  try {
    const { bookId } = req.body;
    const studentId = req.user._id;

    // Check if book exists and is available
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    if (book.availableCopies <= 0) {
      return res.status(400).json({ message: 'No copies available for this book' });
    }

    // Check student's borrow limit
    const activeBorrowings = await Borrowing.countDocuments({
      student: studentId,
      status: 'issued'
    });

    if (activeBorrowings >= MAX_BORROW_LIMIT) {
      return res.status(400).json({
        message: `You have reached the maximum borrow limit of ${MAX_BORROW_LIMIT} books`
      });
    }

    // Check for outstanding fines
    const outstandingFines = await Fine.countDocuments({
      student: studentId,
      status: 'pending'
    });

    if (outstandingFines > 0) {
      return res.status(400).json({
        message: 'You have outstanding fines. Please clear them before borrowing.'
      });
    }

    // Check if student already has this book borrowed
    const existingBorrow = await Borrowing.findOne({
      student: studentId,
      book: bookId,
      status: 'issued'
    });

    if (existingBorrow) {
      return res.status(400).json({ message: 'You already have this book borrowed' });
    }

    // Create borrowing record
    const issueDate = new Date();
    const dueDate = calculateDueDate(issueDate);

    const borrowing = await Borrowing.create({
      student: studentId,
      book: bookId,
      issueDate,
      dueDate
    });

    // Reduce available copies and increment borrow count
    book.availableCopies -= 1;
    book.borrowCount += 1;
    await book.save();

    // Create notification
    await Notification.create({
      user: studentId,
      message: `You have borrowed "${book.title}". Due date: ${dueDate.toLocaleDateString()}`,
      type: 'borrow'
    });

    // Populate response
    await borrowing.populate('book', 'title author coverImage isbn');
    await borrowing.populate('student', 'name email');

    res.status(201).json({
      message: 'Book borrowed successfully',
      borrowing
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Return a book
// @route   POST /api/return
// @access  Student
const returnBook = async (req, res) => {
  try {
    const { borrowingId } = req.body;
    const studentId = req.user._id;

    // Find borrowing record
    const borrowing = await Borrowing.findById(borrowingId).populate('book');
    if (!borrowing) {
      return res.status(404).json({ message: 'Borrowing record not found' });
    }

    if (borrowing.student.toString() !== studentId.toString()) {
      return res.status(403).json({ message: 'This is not your borrowing record' });
    }

    if (borrowing.status === 'returned') {
      return res.status(400).json({ message: 'This book has already been returned' });
    }

    const returnDate = new Date();
    let fineRecord = null;

    // Calculate fine
    const { daysLate, fineAmount, isLate } = calculateFine(borrowing.dueDate, returnDate);

    if (isLate) {
      fineRecord = await Fine.create({
        student: studentId,
        borrowing: borrowingId,
        amount: fineAmount,
        daysLate
      });
    }

    // Update borrowing
    borrowing.status = 'returned';
    borrowing.returnDate = returnDate;
    borrowing.fine = fineRecord ? fineRecord._id : null;
    await borrowing.save();

    // Increase available copies
    const book = await Book.findById(borrowing.book._id);
    book.availableCopies += 1;
    await book.save();

    // Create return record
    const returnRecord = await Return.create({
      borrowing: borrowingId,
      student: studentId,
      book: borrowing.book._id,
      returnDate,
      fine: fineRecord ? fineRecord._id : null
    });

    // Create notification
    let notifMessage = `You have returned "${borrowing.book.title}".`;
    if (isLate) {
      notifMessage += ` Late by ${daysLate} day(s). Fine: ₹${fineAmount}`;
    }

    await Notification.create({
      user: studentId,
      message: notifMessage,
      type: 'return'
    });

    res.json({
      message: 'Book returned successfully',
      returnRecord,
      fine: fineRecord ? {
        amount: fineAmount,
        daysLate,
        status: 'pending'
      } : null
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Renew a book
// @route   POST /api/borrow/renew/:id
// @access  Student
const renewBook = async (req, res) => {
  try {
    const borrowing = await Borrowing.findById(req.params.id).populate('book');
    if (!borrowing) {
      return res.status(404).json({ message: 'Borrowing record not found' });
    }

    if (borrowing.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'This is not your borrowing record' });
    }

    if (borrowing.status !== 'issued') {
      return res.status(400).json({ message: 'Can only renew issued books' });
    }

    if (borrowing.renewCount >= MAX_RENEWALS) {
      return res.status(400).json({
        message: `Maximum ${MAX_RENEWALS} renewals allowed`
      });
    }

    // Extend due date by 14 days from current due date
    const newDueDate = calculateDueDate(borrowing.dueDate);
    borrowing.dueDate = newDueDate;
    borrowing.renewCount += 1;
    await borrowing.save();

    await Notification.create({
      user: req.user._id,
      message: `Book "${borrowing.book.title}" renewed. New due date: ${newDueDate.toLocaleDateString()}`,
      type: 'info'
    });

    res.json({
      message: 'Book renewed successfully',
      newDueDate,
      renewCount: borrowing.renewCount
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get borrow history
// @route   GET /api/borrow/history
// @access  Private
const getBorrowHistory = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = {};

    // If student, show only their history
    if (req.user.role === 'student') {
      query.student = req.user._id;
    }

    if (status) {
      query.status = status;
    }

    const total = await Borrowing.countDocuments(query);
    const borrowings = await Borrowing.find(query)
      .populate('book', 'title author coverImage isbn')
      .populate('student', 'name email studentId department')
      .populate('fine')
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      borrowings,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get fines history
// @route   GET /api/borrow/fines
// @access  Private
const getFines = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = {};

    if (req.user.role === 'student') {
      query.student = req.user._id;
    }

    if (status) {
      query.status = status;
    }

    const total = await Fine.countDocuments(query);
    const fines = await Fine.find(query)
      .populate({
        path: 'borrowing',
        populate: { path: 'book', select: 'title author' }
      })
      .populate('student', 'name email studentId')
      .sort({ createdAt: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    // Calculate total fine amount
    const totalFineAmount = await Fine.aggregate([
      { $match: req.user.role === 'student' ? { student: req.user._id } : {} },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    const pendingFineAmount = await Fine.aggregate([
      {
        $match: {
          ...(req.user.role === 'student' ? { student: req.user._id } : {}),
          status: 'pending'
        }
      },
      { $group: { _id: null, total: { $sum: '$amount' } } }
    ]);

    res.json({
      fines,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      totalFineAmount: totalFineAmount[0]?.total || 0,
      pendingFineAmount: pendingFineAmount[0]?.total || 0
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Download borrow receipt as PDF
// @route   GET /api/borrow/receipt/:id
// @access  Student
const downloadReceipt = async (req, res) => {
  try {
    const borrowing = await Borrowing.findById(req.params.id)
      .populate('book', 'title author isbn')
      .populate('student', 'name email studentId department')
      .populate('fine');

    if (!borrowing) {
      return res.status(404).json({ message: 'Borrowing record not found' });
    }

    // Create PDF
    const doc = new PDFDocument({ size: 'A4', margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${borrowing._id}.pdf`);

    doc.pipe(res);

    // Header
    doc.fontSize(24).font('Helvetica-Bold').text('Smart Library', { align: 'center' });
    doc.fontSize(14).font('Helvetica').text('Borrow Receipt', { align: 'center' });
    doc.moveDown();

    // Divider
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();

    // Receipt details
    doc.fontSize(11).font('Helvetica-Bold').text('Receipt ID: ', { continued: true });
    doc.font('Helvetica').text(borrowing._id.toString());
    doc.moveDown(0.5);

    doc.font('Helvetica-Bold').text('Date: ', { continued: true });
    doc.font('Helvetica').text(new Date().toLocaleDateString());
    doc.moveDown();

    // Student details
    doc.fontSize(13).font('Helvetica-Bold').text('Student Details');
    doc.moveDown(0.3);
    doc.fontSize(11).font('Helvetica');
    doc.text(`Name: ${borrowing.student.name}`);
    doc.text(`Email: ${borrowing.student.email}`);
    doc.text(`Student ID: ${borrowing.student.studentId || 'N/A'}`);
    doc.text(`Department: ${borrowing.student.department || 'N/A'}`);
    doc.moveDown();

    // Book details
    doc.fontSize(13).font('Helvetica-Bold').text('Book Details');
    doc.moveDown(0.3);
    doc.fontSize(11).font('Helvetica');
    doc.text(`Title: ${borrowing.book.title}`);
    doc.text(`Author: ${borrowing.book.author}`);
    doc.text(`ISBN: ${borrowing.book.isbn}`);
    doc.moveDown();

    // Borrow details
    doc.fontSize(13).font('Helvetica-Bold').text('Borrow Details');
    doc.moveDown(0.3);
    doc.fontSize(11).font('Helvetica');
    doc.text(`Issue Date: ${borrowing.issueDate.toLocaleDateString()}`);
    doc.text(`Due Date: ${borrowing.dueDate.toLocaleDateString()}`);
    doc.text(`Status: ${borrowing.status.toUpperCase()}`);

    if (borrowing.returnDate) {
      doc.text(`Return Date: ${borrowing.returnDate.toLocaleDateString()}`);
    }

    if (borrowing.fine) {
      doc.moveDown();
      doc.fontSize(13).font('Helvetica-Bold').text('Fine Details');
      doc.moveDown(0.3);
      doc.fontSize(11).font('Helvetica');
      doc.text(`Days Late: ${borrowing.fine.daysLate}`);
      doc.text(`Fine Amount: ₹${borrowing.fine.amount}`);
      doc.text(`Status: ${borrowing.fine.status.toUpperCase()}`);
    }

    doc.moveDown(2);

    // Footer
    doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
    doc.moveDown();
    doc.fontSize(9).text('This is a computer-generated receipt. No signature required.', { align: 'center' });
    doc.text('Smart Library Management System', { align: 'center' });

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Pay fine
// @route   PUT /api/borrow/fines/:id/pay
// @access  Admin
const payFine = async (req, res) => {
  try {
    const fine = await Fine.findById(req.params.id);
    if (!fine) {
      return res.status(404).json({ message: 'Fine not found' });
    }

    fine.status = 'paid';
    fine.paidDate = new Date();
    await fine.save();

    await Notification.create({
      user: fine.student,
      message: `Your fine of ₹${fine.amount} has been marked as paid.`,
      type: 'success'
    });

    res.json({ message: 'Fine marked as paid', fine });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  borrowBook, returnBook, renewBook,
  getBorrowHistory, getFines, downloadReceipt, payFine
};

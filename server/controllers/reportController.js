const Borrowing = require('../models/Borrowing');
const Return = require('../models/Return');
const Fine = require('../models/Fine');
const User = require('../models/User');
const Book = require('../models/Book');
const PDFDocument = require('pdfkit');

// Helper to format date
const formatDate = (date) => new Date(date).toLocaleDateString('en-IN');

// @desc    Get report data
// @route   GET /api/reports/:type
// @access  Admin
const getReport = async (req, res) => {
  try {
    const { type } = req.params;
    const { startDate, endDate, page = 1, limit = 20 } = req.query;

    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(new Date(endDate).setHours(23, 59, 59))
        }
      };
    }

    let data, total;

    switch (type) {
      case 'borrow':
        total = await Borrowing.countDocuments(dateFilter);
        data = await Borrowing.find(dateFilter)
          .populate('book', 'title author isbn')
          .populate('student', 'name email studentId department')
          .sort({ createdAt: -1 })
          .skip((parseInt(page) - 1) * parseInt(limit))
          .limit(parseInt(limit));
        break;

      case 'return':
        total = await Return.countDocuments(dateFilter);
        data = await Return.find(dateFilter)
          .populate('book', 'title author isbn')
          .populate('student', 'name email studentId')
          .populate('fine')
          .sort({ createdAt: -1 })
          .skip((parseInt(page) - 1) * parseInt(limit))
          .limit(parseInt(limit));
        break;

      case 'fine':
        total = await Fine.countDocuments(dateFilter);
        data = await Fine.find(dateFilter)
          .populate({
            path: 'borrowing',
            populate: { path: 'book', select: 'title author' }
          })
          .populate('student', 'name email studentId')
          .sort({ createdAt: -1 })
          .skip((parseInt(page) - 1) * parseInt(limit))
          .limit(parseInt(limit));
        break;

      case 'student':
        total = await User.countDocuments({ role: 'student', ...dateFilter });
        data = await User.find({ role: 'student', ...dateFilter })
          .select('-password')
          .sort({ createdAt: -1 })
          .skip((parseInt(page) - 1) * parseInt(limit))
          .limit(parseInt(limit));
        break;

      case 'book':
        total = await Book.countDocuments(dateFilter);
        data = await Book.find(dateFilter)
          .populate('category', 'name')
          .sort({ createdAt: -1 })
          .skip((parseInt(page) - 1) * parseInt(limit))
          .limit(parseInt(limit));
        break;

      default:
        return res.status(400).json({ message: 'Invalid report type' });
    }

    res.json({
      data,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      type
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Export report as CSV
// @route   GET /api/reports/export/:type
// @access  Admin
const exportReport = async (req, res) => {
  try {
    const { type } = req.params;
    const { format = 'csv', startDate, endDate } = req.query;

    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(new Date(endDate).setHours(23, 59, 59))
        }
      };
    }

    let data, fields;

    switch (type) {
      case 'borrow':
        data = await Borrowing.find(dateFilter)
          .populate('book', 'title author isbn')
          .populate('student', 'name email studentId')
          .sort({ createdAt: -1 });
        fields = ['Student', 'Book', 'ISBN', 'Issue Date', 'Due Date', 'Status'];
        data = data.map(d => ({
          Student: d.student?.name || 'N/A',
          Book: d.book?.title || 'N/A',
          ISBN: d.book?.isbn || 'N/A',
          'Issue Date': formatDate(d.issueDate),
          'Due Date': formatDate(d.dueDate),
          Status: d.status
        }));
        break;

      case 'return':
        data = await Return.find(dateFilter)
          .populate('book', 'title author')
          .populate('student', 'name email')
          .populate('fine')
          .sort({ createdAt: -1 });
        fields = ['Student', 'Book', 'Return Date', 'Fine Amount'];
        data = data.map(d => ({
          Student: d.student?.name || 'N/A',
          Book: d.book?.title || 'N/A',
          'Return Date': formatDate(d.returnDate),
          'Fine Amount': d.fine ? `₹${d.fine.amount}` : '₹0'
        }));
        break;

      case 'fine':
        data = await Fine.find(dateFilter)
          .populate({
            path: 'borrowing',
            populate: { path: 'book', select: 'title' }
          })
          .populate('student', 'name email')
          .sort({ createdAt: -1 });
        fields = ['Student', 'Book', 'Amount', 'Days Late', 'Status', 'Date'];
        data = data.map(d => ({
          Student: d.student?.name || 'N/A',
          Book: d.borrowing?.book?.title || 'N/A',
          Amount: `₹${d.amount}`,
          'Days Late': d.daysLate,
          Status: d.status,
          Date: formatDate(d.createdAt)
        }));
        break;

      case 'student':
        data = await User.find({ role: 'student', ...dateFilter })
          .select('-password')
          .sort({ createdAt: -1 });
        fields = ['Name', 'Email', 'Student ID', 'Department', 'Phone', 'Joined'];
        data = data.map(d => ({
          Name: d.name,
          Email: d.email,
          'Student ID': d.studentId || 'N/A',
          Department: d.department || 'N/A',
          Phone: d.phone || 'N/A',
          Joined: formatDate(d.createdAt)
        }));
        break;

      case 'book':
        data = await Book.find(dateFilter)
          .populate('category', 'name')
          .sort({ createdAt: -1 });
        fields = ['Title', 'Author', 'ISBN', 'Category', 'Quantity', 'Available', 'Status'];
        data = data.map(d => ({
          Title: d.title,
          Author: d.author,
          ISBN: d.isbn,
          Category: d.category?.name || 'N/A',
          Quantity: d.quantity,
          Available: d.availableCopies,
          Status: d.status
        }));
        break;

      default:
        return res.status(400).json({ message: 'Invalid report type' });
    }

    if (format === 'pdf') {
      // Generate PDF
      const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 30 });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.pdf`);
      doc.pipe(res);

      // Title
      doc.fontSize(18).font('Helvetica-Bold').text(`${type.charAt(0).toUpperCase() + type.slice(1)} Report`, { align: 'center' });
      doc.fontSize(10).font('Helvetica').text(`Generated on: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown();

      // Table header
      const colWidth = (doc.page.width - 60) / fields.length;
      let x = 30;
      const headerY = doc.y;

      doc.fontSize(9).font('Helvetica-Bold');
      fields.forEach(field => {
        doc.text(field, x, headerY, { width: colWidth, align: 'left' });
        x += colWidth;
      });

      doc.moveDown(0.5);
      doc.moveTo(30, doc.y).lineTo(doc.page.width - 30, doc.y).stroke();
      doc.moveDown(0.3);

      // Table rows
      doc.font('Helvetica').fontSize(8);
      data.forEach(row => {
        if (doc.y > doc.page.height - 50) {
          doc.addPage();
        }
        x = 30;
        const rowY = doc.y;
        fields.forEach(field => {
          doc.text(String(row[field] || ''), x, rowY, { width: colWidth, align: 'left' });
          x += colWidth;
        });
        doc.moveDown(0.8);
      });

      doc.end();
    } else {
      // Generate CSV
      const csvHeader = fields.join(',');
      const csvRows = data.map(row =>
        fields.map(field => `"${String(row[field] || '').replace(/"/g, '""')}"`).join(',')
      );
      const csv = [csvHeader, ...csvRows].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename=${type}-report.csv`);
      res.send(csv);
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getReport, exportReport };

const Book = require('../models/Book');
const Category = require('../models/Category');
const Notification = require('../models/Notification');
const { generateQRCode, generateBarcode } = require('../utils/qrCodeGenerator');

// @desc    Get all books with search, filter, and pagination
// @route   GET /api/books
// @access  Private
const getBooks = async (req, res) => {
  try {
    const {
      search,
      category,
      status,
      language,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 12
    } = req.query;

    const query = {};

    // Search by title, author, isbn, publisher
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } },
        { isbn: { $regex: search, $options: 'i' } },
        { publisher: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by category
    if (category) {
      query.category = category;
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by language
    if (language) {
      query.language = { $regex: language, $options: 'i' };
    }

    const total = await Book.countDocuments(query);
    const books = await Book.find(query)
      .populate('category', 'name')
      .sort({ [sortBy]: sortOrder === 'desc' ? -1 : 1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    res.json({
      books,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit))
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single book
// @route   GET /api/books/:id
// @access  Private
const getBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id)
      .populate('category', 'name')
      .populate('reviews.user', 'name profilePicture')
      .populate('ratings.user', 'name');

    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    res.json(book);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add new book
// @route   POST /api/books
// @access  Admin
const addBook = async (req, res) => {
  try {
    const {
      title, author, isbn, category, publisher,
      publishedYear, language, shelfNumber, quantity,
      description
    } = req.body;

    // Check for duplicate ISBN
    const existingBook = await Book.findOne({ isbn });
    if (existingBook) {
      return res.status(400).json({ message: 'A book with this ISBN already exists' });
    }

    // Handle cover image
    let coverImage = '';
    if (req.file) {
      coverImage = `/uploads/books/${req.file.filename}`;
    }

    const book = await Book.create({
      title,
      author,
      isbn,
      category,
      publisher,
      publishedYear: publishedYear || null,
      language: language || 'English',
      shelfNumber,
      quantity: parseInt(quantity) || 1,
      availableCopies: parseInt(quantity) || 1,
      coverImage,
      description
    });

    // Generate QR code and barcode
    book.qrCode = await generateQRCode(book);
    book.barcode = await generateBarcode(isbn, book._id);
    await book.save();

    // Update category book count
    await Category.findByIdAndUpdate(category, { $inc: { bookCount: 1 } });

    // Populate category for response
    await book.populate('category', 'name');

    res.status(201).json(book);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update book
// @route   PUT /api/books/:id
// @access  Admin
const updateBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    const updateData = { ...req.body };

    // Handle cover image update
    if (req.file) {
      updateData.coverImage = `/uploads/books/${req.file.filename}`;
    }

    // If quantity changed, adjust available copies proportionally
    if (updateData.quantity) {
      const quantityDiff = parseInt(updateData.quantity) - book.quantity;
      updateData.availableCopies = Math.max(0, book.availableCopies + quantityDiff);
    }

    // If category changed, update counts
    if (updateData.category && updateData.category !== book.category.toString()) {
      await Category.findByIdAndUpdate(book.category, { $inc: { bookCount: -1 } });
      await Category.findByIdAndUpdate(updateData.category, { $inc: { bookCount: 1 } });
    }

    const updatedBook = await Book.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true
    }).populate('category', 'name');

    res.json(updatedBook);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete book
// @route   DELETE /api/books/:id
// @access  Admin
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    // Update category book count
    await Category.findByIdAndUpdate(book.category, { $inc: { bookCount: -1 } });

    await Book.findByIdAndDelete(req.params.id);
    res.json({ message: 'Book deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Add review to book
// @route   POST /api/books/:id/review
// @access  Student
const addReview = async (req, res) => {
  try {
    const { review, rating } = req.body;
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    // Check if user already reviewed
    const existingReview = book.reviews.find(
      r => r.user.toString() === req.user._id.toString()
    );

    if (existingReview) {
      // Update existing review
      existingReview.review = review;
      existingReview.rating = rating;
    } else {
      book.reviews.push({
        user: req.user._id,
        userName: req.user.name,
        review,
        rating
      });
    }

    await book.save();
    await book.populate('reviews.user', 'name profilePicture');
    res.json(book.reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Rate a book
// @route   POST /api/books/:id/rate
// @access  Student
const rateBook = async (req, res) => {
  try {
    const { rating } = req.body;
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    // Check if user already rated
    const existingRating = book.ratings.find(
      r => r.user.toString() === req.user._id.toString()
    );

    if (existingRating) {
      existingRating.rating = rating;
    } else {
      book.ratings.push({ user: req.user._id, rating });
    }

    book.updateAverageRating();
    await book.save();

    res.json({ averageRating: book.averageRating, totalRatings: book.ratings.length });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle wishlist
// @route   POST /api/books/:id/wishlist
// @access  Student
const toggleWishlist = async (req, res) => {
  try {
    const user = req.user;
    const bookId = req.params.id;

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    const index = user.wishlist.indexOf(bookId);
    if (index > -1) {
      user.wishlist.splice(index, 1);
      await user.save();
      res.json({ message: 'Book removed from wishlist', inWishlist: false });
    } else {
      user.wishlist.push(bookId);
      await user.save();
      res.json({ message: 'Book added to wishlist', inWishlist: true });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Toggle favorite
// @route   POST /api/books/:id/favorite
// @access  Student
const toggleFavorite = async (req, res) => {
  try {
    const user = req.user;
    const bookId = req.params.id;

    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({ message: 'Book not found' });
    }

    const index = user.favorites.indexOf(bookId);
    if (index > -1) {
      user.favorites.splice(index, 1);
      await user.save();
      res.json({ message: 'Book removed from favorites', isFavorite: false });
    } else {
      user.favorites.push(bookId);
      await user.save();
      res.json({ message: 'Book added to favorites', isFavorite: true });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get most borrowed books
// @route   GET /api/books/most-borrowed
// @access  Private
const getMostBorrowed = async (req, res) => {
  try {
    const books = await Book.find()
      .sort({ borrowCount: -1 })
      .limit(10)
      .populate('category', 'name');
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get recently added books
// @route   GET /api/books/recently-added
// @access  Private
const getRecentlyAdded = async (req, res) => {
  try {
    const books = await Book.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('category', 'name');
    res.json(books);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getBooks, getBook, addBook, updateBook, deleteBook,
  addReview, rateBook, toggleWishlist, toggleFavorite,
  getMostBorrowed, getRecentlyAdded
};

const mongoose = require('mongoose');

const returnSchema = new mongoose.Schema({
  borrowing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Borrowing',
    required: true
  },
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true
  },
  returnDate: {
    type: Date,
    default: Date.now
  },
  fine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Fine',
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Return', returnSchema);

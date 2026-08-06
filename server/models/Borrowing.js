const mongoose = require('mongoose');

const borrowingSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Student is required']
  },
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: [true, 'Book is required']
  },
  issueDate: {
    type: Date,
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: true
  },
  returnDate: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['issued', 'returned', 'overdue'],
    default: 'issued'
  },
  renewCount: {
    type: Number,
    default: 0,
    max: [2, 'Maximum 2 renewals allowed']
  },
  fine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Fine',
    default: null
  }
}, {
  timestamps: true
});

// Auto-set due date to 14 days from issue date if not provided
borrowingSchema.pre('save', function(next) {
  if (this.isNew && !this.dueDate) {
    this.dueDate = new Date(this.issueDate.getTime() + 14 * 24 * 60 * 60 * 1000);
  }
  next();
});

module.exports = mongoose.model('Borrowing', borrowingSchema);

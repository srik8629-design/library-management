// Fine calculation utility
// Borrow duration: 14 days
// Fine: ₹10 per extra day

const BORROW_DURATION_DAYS = 14;
const FINE_PER_DAY = 10; // ₹10 per day

/**
 * Calculate fine for a late return
 * @param {Date} dueDate - The due date for the book return
 * @param {Date} returnDate - The actual return date (defaults to now)
 * @returns {{ daysLate: number, fineAmount: number, isLate: boolean }}
 */
const calculateFine = (dueDate, returnDate = new Date()) => {
  const due = new Date(dueDate);
  const returned = new Date(returnDate);

  // Set times to midnight for accurate day calculation
  due.setHours(0, 0, 0, 0);
  returned.setHours(0, 0, 0, 0);

  const diffTime = returned.getTime() - due.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) {
    return {
      daysLate: 0,
      fineAmount: 0,
      isLate: false
    };
  }

  return {
    daysLate: diffDays,
    fineAmount: diffDays * FINE_PER_DAY,
    isLate: true
  };
};

/**
 * Calculate due date from issue date
 * @param {Date} issueDate - The issue date
 * @returns {Date} - The due date
 */
const calculateDueDate = (issueDate = new Date()) => {
  const due = new Date(issueDate);
  due.setDate(due.getDate() + BORROW_DURATION_DAYS);
  return due;
};

module.exports = { calculateFine, calculateDueDate, BORROW_DURATION_DAYS, FINE_PER_DAY };

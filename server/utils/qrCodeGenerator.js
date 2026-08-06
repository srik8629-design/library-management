const QRCode = require('qrcode');
const bwipjs = require('bwip-js');
const path = require('path');
const fs = require('fs');

// Ensure QR code directory exists
const qrDir = path.join(__dirname, '..', 'uploads', 'qrcodes');
if (!fs.existsSync(qrDir)) {
  fs.mkdirSync(qrDir, { recursive: true });
}

/**
 * Generate QR code for a book
 * @param {Object} book - Book object with _id, title, isbn
 * @returns {string} - File path of generated QR code
 */
const generateQRCode = async (book) => {
  try {
    const data = JSON.stringify({
      id: book._id,
      title: book.title,
      isbn: book.isbn,
      type: 'smart_library_book'
    });

    const filename = `qr-${book._id}.png`;
    const filePath = path.join(qrDir, filename);

    await QRCode.toFile(filePath, data, {
      width: 300,
      margin: 2,
      color: {
        dark: '#1a1a2e',
        light: '#ffffff'
      }
    });

    return `/uploads/qrcodes/${filename}`;
  } catch (error) {
    console.error('QR code generation failed:', error.message);
    return '';
  }
};

/**
 * Generate barcode for a book using ISBN
 * @param {string} isbn - ISBN of the book
 * @param {string} bookId - Book ID for filename
 * @returns {string} - File path of generated barcode
 */
const generateBarcode = async (isbn, bookId) => {
  try {
    const barcodeDir = path.join(__dirname, '..', 'uploads', 'barcodes');
    if (!fs.existsSync(barcodeDir)) {
      fs.mkdirSync(barcodeDir, { recursive: true });
    }

    const filename = `barcode-${bookId}.png`;
    const filePath = path.join(barcodeDir, filename);

    const png = await bwipjs.toBuffer({
      bcid: 'code128',
      text: isbn,
      scale: 3,
      height: 10,
      includetext: true,
      textxalign: 'center'
    });

    fs.writeFileSync(filePath, png);
    return `/uploads/barcodes/${filename}`;
  } catch (error) {
    console.error('Barcode generation failed:', error.message);
    return '';
  }
};

module.exports = { generateQRCode, generateBarcode };

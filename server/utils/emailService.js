const nodemailer = require('nodemailer');

// Create transporter (configured via environment variables)
const createTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
};

/**
 * Send email
 * @param {Object} options - Email options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.html - Email HTML body
 */
const sendEmail = async ({ to, subject, html }) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: `"Smart Library" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email sent:', info.messageId);
    return info;
  } catch (error) {
    console.error('Email sending failed:', error.message);
    // Don't throw - email failures shouldn't break the app
    return null;
  }
};

/**
 * Send password reset email
 */
const sendPasswordResetEmail = async (email, resetToken, name) => {
  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">📚 Smart Library</h1>
      </div>
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #333;">Password Reset Request</h2>
        <p style="color: #666;">Hello ${name},</p>
        <p style="color: #666;">You requested to reset your password. Click the button below to set a new password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${resetUrl}" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold;">Reset Password</a>
        </div>
        <p style="color: #999; font-size: 12px;">This link will expire in 30 minutes. If you didn't request this, please ignore this email.</p>
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject: 'Password Reset - Smart Library', html });
};

/**
 * Send due date reminder email
 */
const sendDueDateReminder = async (email, name, bookTitle, dueDate) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0;">📚 Smart Library</h1>
      </div>
      <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
        <h2 style="color: #333;">Book Return Reminder</h2>
        <p style="color: #666;">Hello ${name},</p>
        <p style="color: #666;">This is a reminder that your borrowed book <strong>"${bookTitle}"</strong> is due on <strong>${new Date(dueDate).toLocaleDateString()}</strong>.</p>
        <p style="color: #666;">Please return the book on time to avoid late fees (₹10/day).</p>
        <p style="color: #999; font-size: 12px;">Thank you for using Smart Library!</p>
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject: 'Book Return Reminder - Smart Library', html });
};

module.exports = { sendEmail, sendPasswordResetEmail, sendDueDateReminder };

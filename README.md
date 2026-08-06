# Smart Library Management System

A full-stack Library Management System built with the MERN stack (MongoDB, Express, React, Node.js). 

## Features
- **Role-based Authentication**: Separate portals for Admin and Students.
- **Admin Dashboard**: Manage books, categories, students, view borrowing history, and track fines.
- **Student Dashboard**: Browse books, borrow, return, renew, and track fines.
- **Advanced Book Management**: Add books with cover images, QR codes, and barcodes.
- **Borrowing & Fines**: Automatic fine calculation based on 14-day return policy.
- **Reporting**: Generate and export reports as PDF or CSV.
- **Notifications**: Real-time toast notifications for actions.

## Technology Stack
- **Frontend**: React.js (Vite), Tailwind CSS, React Router DOM, Axios, Chart.js, Framer Motion.
- **Backend**: Node.js, Express.js, MongoDB, Mongoose, JWT, bcryptjs.

## Installation

### Prerequisites
- Node.js (v18+)
- MongoDB (Local or Atlas URL)

### Environment Variables
1. Create a `.env` file in the `server` directory (use `.env.example` as a template).
2. Create a `.env` file in the `client` directory (use `.env.example` as a template).

### Setup Backend
```bash
cd server
npm install
npm run seed  # Creates default Admin and categories
npm run dev
```
Backend runs on `http://localhost:5000`.

### Setup Frontend
```bash
cd client
npm install
npm run dev
```
Frontend runs on `http://localhost:5173`.

## Default Credentials
- **Admin**: `admin@library.com` / `admin123`

## Folder Structure
```
library-management/
├── client/          # React Frontend
└── server/          # Node.js/Express Backend
```

## Future Improvements
- Email Notifications (SMTP integration built-in, needs credentials)
- Cloud Storage for images (Cloudinary/S3 integration)
- Payment Gateway integration for fines

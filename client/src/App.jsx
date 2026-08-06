import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import AuthLayout from './layouts/AuthLayout';
import AdminLayout from './layouts/AdminLayout';
import StudentLayout from './layouts/StudentLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Login from './pages/Login';
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import ManageBooks from './pages/admin/ManageBooks';
import BrowseBooks from './pages/student/BrowseBooks';
import Register from './pages/Register';
import ManageStudents from './pages/admin/ManageStudents';
import BorrowHistory from './pages/admin/BorrowHistory';
import MyBorrows from './pages/student/MyBorrows';

function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" />
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-inter transition-colors duration-200">
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminLayout /></ProtectedRoute>}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="books" element={<ManageBooks />} />
            <Route path="students" element={<ManageStudents />} />
            <Route path="history" element={<BorrowHistory />} />
            {/* Add more admin routes here */}
          </Route>

          <Route path="/student" element={<ProtectedRoute allowedRoles={['student']}><StudentLayout /></ProtectedRoute>}>
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="books" element={<BrowseBooks />} />
            <Route path="borrows" element={<MyBorrows />} />
            {/* Add more student routes here */}
          </Route>
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;

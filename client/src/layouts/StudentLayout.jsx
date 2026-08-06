import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const StudentLayout = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex bg-gray-100 dark:bg-gray-900">
      <aside className="w-64 bg-white dark:bg-gray-800 shadow-md">
        <div className="p-4 text-xl font-bold font-outfit text-primary-600">Student Portal</div>
        <nav className="mt-4 px-2 space-y-2">
          <Link to="/student/dashboard" className="block px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">Dashboard</Link>
          <Link to="/student/books" className="block px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">Browse Books</Link>
          <Link to="/student/borrows" className="block px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">My Borrows</Link>
        </nav>
      </aside>
      <main className="flex-1 p-8 overflow-y-auto">
        <header className="flex justify-end mb-8">
          <button onClick={logout} className="text-red-500 hover:text-red-700">Logout</button>
        </header>
        <Outlet />
      </main>
    </div>
  );
};

export default StudentLayout;

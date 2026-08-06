import { useEffect, useState } from 'react';
import api from '../../api/axios';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const { data } = await api.get('/dashboard/admin');
        setStats(data.stats);
      } catch (error) {
        console.error(error);
      }
    };
    fetchStats();
  }, []);

  if (!stats) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold font-outfit mb-6">Dashboard Overview</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card p-6">
          <h3 className="text-gray-500 text-sm">Total Books</h3>
          <p className="text-3xl font-bold mt-2">{stats.totalBooks}</p>
        </div>
        <div className="card p-6">
          <h3 className="text-gray-500 text-sm">Books Borrowed</h3>
          <p className="text-3xl font-bold mt-2">{stats.booksBorrowed}</p>
        </div>
        <div className="card p-6">
          <h3 className="text-gray-500 text-sm">Registered Students</h3>
          <p className="text-3xl font-bold mt-2">{stats.registeredStudents}</p>
        </div>
        <div className="card p-6">
          <h3 className="text-gray-500 text-sm">Overdue Books</h3>
          <p className="text-3xl font-bold mt-2 text-red-500">{stats.overdueBooks}</p>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

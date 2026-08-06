import { useEffect, useState } from 'react';
import api from '../../api/axios';

const StudentDashboard = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/dashboard/student');
        setData(res.data);
      } catch (error) {
        console.error(error);
      }
    };
    fetchStats();
  }, []);

  if (!data) return <div>Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold font-outfit mb-6">My Dashboard</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="card p-6 border-l-4 border-primary-500">
          <h3 className="text-gray-500 text-sm">Currently Borrowed</h3>
          <p className="text-3xl font-bold mt-2">{data.stats.currentBorrows}</p>
        </div>
        <div className="card p-6 border-l-4 border-green-500">
          <h3 className="text-gray-500 text-sm">Total Returned</h3>
          <p className="text-3xl font-bold mt-2">{data.stats.totalReturned}</p>
        </div>
        <div className="card p-6 border-l-4 border-red-500">
          <h3 className="text-gray-500 text-sm">Current Fines</h3>
          <p className="text-3xl font-bold mt-2">₹{data.stats.currentFine}</p>
        </div>
      </div>
      
      <h2 className="text-xl font-bold font-outfit mb-4">Current Borrows</h2>
      <div className="card p-4">
        {data.currentBorrows.length === 0 ? (
          <p className="text-gray-500">You haven't borrowed any books currently.</p>
        ) : (
          <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {data.currentBorrows.map(borrow => (
              <li key={borrow._id} className="py-4 flex justify-between">
                <div>
                  <p className="font-semibold">{borrow.book.title}</p>
                  <p className="text-sm text-gray-500">Due: {new Date(borrow.dueDate).toLocaleDateString()}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;

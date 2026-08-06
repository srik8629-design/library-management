import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';

const BorrowHistory = () => {
  const [borrowings, setBorrowings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = async () => {
    try {
      // By default this gets all history for admin
      const { data } = await api.get('/borrow/history');
      setBorrowings(data.borrowings || []);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load borrow history');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold font-outfit">Borrowing History</h1>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
              <tr>
                <th className="p-4 font-semibold">Book Details</th>
                <th className="p-4 font-semibold">Student Details</th>
                <th className="p-4 font-semibold">Issue Date</th>
                <th className="p-4 font-semibold">Due Date</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Fine</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {borrowings.map((record) => {
                const isOverdue = new Date(record.dueDate) < new Date() && record.status === 'issued';
                
                return (
                  <tr key={record._id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-primary-600">{record.book?.title}</div>
                      <div className="text-sm text-gray-500">ISBN: {record.book?.isbn}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{record.student?.name}</div>
                      <div className="text-sm text-gray-500">{record.student?.email}</div>
                    </td>
                    <td className="p-4 text-gray-600 dark:text-gray-300">
                      {new Date(record.issueDate).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <span className={`${isOverdue ? 'text-red-500 font-semibold' : 'text-gray-600 dark:text-gray-300'}`}>
                        {new Date(record.dueDate).toLocaleDateString()}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        record.status === 'returned' ? 'bg-green-100 text-green-800' : 
                        isOverdue ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {isOverdue ? 'overdue' : record.status}
                      </span>
                    </td>
                    <td className="p-4">
                      {record.fine ? (
                        <span className={`font-medium ${record.fine.status === 'pending' ? 'text-red-500' : 'text-green-500'}`}>
                          ₹{record.fine.amount} ({record.fine.status})
                        </span>
                      ) : (
                        <span className="text-gray-400">None</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {borrowings.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">
                    No borrowing records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default BorrowHistory;

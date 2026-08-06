import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';

const MyBorrows = () => {
  const [borrowings, setBorrowings] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMyBorrows = async () => {
    try {
      const { data } = await api.get('/borrow/history');
      setBorrowings(data.borrowings || []);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load your borrow history');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyBorrows();
  }, []);

  const handleReturn = async (borrowingId) => {
    try {
      const res = await api.post('/borrow/return', { borrowingId });
      toast.success(res.data.message || 'Book returned successfully');
      
      if (res.data.fine) {
        toast.error(`A fine of ₹${res.data.fine.amount} was added for late return.`);
      }
      
      fetchMyBorrows(); // Refresh the list
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to return book');
    }
  };

  const handleRenew = async (borrowingId) => {
    try {
      await api.post(`/borrow/renew/${borrowingId}`);
      toast.success('Book renewed successfully for 14 days');
      fetchMyBorrows(); // Refresh the list
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to renew book');
    }
  };

  const handleDownloadReceipt = async (borrowingId) => {
    try {
      const response = await api.get(`/borrow/receipt/${borrowingId}`, {
        responseType: 'blob', // Important for downloading files
      });
      
      // Create a blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `receipt-${borrowingId}.pdf`);
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error('Failed to download receipt');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold font-outfit">My Borrows</h1>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
              <tr>
                <th className="p-4 font-semibold">Book Title</th>
                <th className="p-4 font-semibold">Issue Date</th>
                <th className="p-4 font-semibold">Due Date</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Renewals</th>
                <th className="p-4 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {borrowings.map((record) => {
                const isOverdue = new Date(record.dueDate) < new Date() && record.status === 'issued';
                
                return (
                  <tr key={record._id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                    <td className="p-4">
                      <div className="font-medium text-gray-900 dark:text-gray-100">{record.book?.title}</div>
                      <div className="text-sm text-gray-500">{record.book?.author}</div>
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
                    <td className="p-4 text-gray-600 dark:text-gray-300">
                      {record.renewCount} / 2
                    </td>
                    <td className="p-4 space-x-3">
                      {record.status === 'issued' && (
                        <>
                          <button 
                            onClick={() => handleReturn(record._id)}
                            className="text-primary-600 hover:text-primary-700 hover:underline font-medium"
                          >
                            Return
                          </button>
                          {record.renewCount < 2 && (
                            <button 
                              onClick={() => handleRenew(record._id)}
                              className="text-amber-600 hover:text-amber-700 hover:underline font-medium"
                            >
                              Renew
                            </button>
                          )}
                        </>
                      )}
                      
                      <button 
                        onClick={() => handleDownloadReceipt(record._id)}
                        className="text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:underline"
                        title="Download Receipt"
                      >
                        Receipt
                      </button>
                    </td>
                  </tr>
                );
              })}
              {borrowings.length === 0 && (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">
                    You have no borrowing history.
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

export default MyBorrows;

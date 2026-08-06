import { useState, useEffect } from 'react';
import api from '../../api/axios';
import { toast } from 'react-hot-toast';

const BrowseBooks = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchBooks = async () => {
    try {
      const { data } = await api.get('/books');
      setBooks(data.books || []);
      setLoading(false);
    } catch (error) {
      toast.error('Failed to load books');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, []);

  const handleBorrow = async (bookId) => {
    try {
      await api.post('/borrow', { bookId });
      toast.success('Book borrowed successfully');
      fetchBooks(); // Refresh available copies
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to borrow book');
    }
  };

  if (loading) return <div>Loading Books...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold font-outfit mb-6">Browse Books</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {books.map((book) => (
          <div key={book._id} className="card p-4 flex flex-col h-full hover:shadow-lg transition-shadow">
            <div className="flex-1">
              <h3 className="font-bold text-lg leading-tight mb-1">{book.title}</h3>
              <p className="text-gray-500 text-sm mb-2">{book.author}</p>
              <span className="inline-block px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs rounded mb-4">
                {book.category?.name}
              </span>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <span className={`text-sm font-medium ${book.status === 'Available' ? 'text-green-500' : 'text-red-500'}`}>
                {book.availableCopies} available
              </span>
              <button
                onClick={() => handleBorrow(book._id)}
                disabled={book.status !== 'Available'}
                className={`px-3 py-1.5 rounded text-sm font-medium ${book.status === 'Available'
                    ? 'bg-primary-600 text-white hover:bg-primary-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
              >
                Borrow
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default BrowseBooks;

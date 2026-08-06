import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await login(email, password, isAdmin);
    if (success) {
      navigate(isAdmin ? '/admin/dashboard' : '/student/dashboard');
    }
  };

  return (
    <div className="card p-8">
      <h2 className="text-2xl font-bold font-outfit text-center mb-6 text-primary-600">
        {isAdmin ? 'Admin Login' : 'Student Login'}
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input 
            type="email" 
            className="input-field" 
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input 
            type="password" 
            className="input-field" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        
        <div className="flex items-center justify-between mt-4">
          <label className="flex items-center text-sm">
            <input 
              type="checkbox" 
              className="mr-2 rounded text-primary-600 focus:ring-primary-500"
              checked={isAdmin}
              onChange={(e) => setIsAdmin(e.target.checked)}
            />
            Login as Admin
          </label>
        </div>

        <button type="submit" className="w-full btn-primary mt-6">
          Sign In
        </button>
      </form>

      {!isAdmin && (
        <p className="mt-4 text-center text-sm">
          Don't have an account? <Link to="/register" className="text-primary-600 hover:underline">Register here</Link>
        </p>
      )}
    </div>
  );
};

export default Login;

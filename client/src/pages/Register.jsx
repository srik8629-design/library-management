import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    department: '',
    studentId: ''
  });
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const success = await register(formData);
    if (success) {
      navigate('/student/dashboard');
    }
  };

  return (
    <div className="card p-8">
      <h2 className="text-2xl font-bold font-outfit text-center mb-6 text-primary-600">
        Student Registration
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Full Name</label>
          <input 
            type="text" 
            name="name"
            className="input-field" 
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input 
            type="email" 
            name="email"
            className="input-field" 
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Password</label>
          <input 
            type="password" 
            name="password"
            className="input-field" 
            value={formData.password}
            onChange={handleChange}
            required
            minLength="6"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Student ID (Optional)</label>
          <input 
            type="text" 
            name="studentId"
            className="input-field" 
            value={formData.studentId}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Department (Optional)</label>
          <input 
            type="text" 
            name="department"
            className="input-field" 
            value={formData.department}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone (Optional)</label>
          <input 
            type="text" 
            name="phone"
            className="input-field" 
            value={formData.phone}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="w-full btn-primary mt-6">
          Register
        </button>
      </form>
      
      <p className="mt-4 text-center text-sm">
        Already have an account? <Link to="/login" className="text-primary-600 hover:underline">Login here</Link>
      </p>
    </div>
  );
};

export default Register;

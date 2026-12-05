import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function AdminSettings() {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [specialty, setSpecialty] = useState('Fiber');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();
  
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  const handleAddEngineer = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_URL}/technicians/`, 
        { name, phone, specialty },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage(`Successfully added ${name}!`);
      setName(''); setPhone(''); // Clear form
    } catch (err) {
      setMessage('Failed to add engineer.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-xl mx-auto bg-gray-800 p-6 rounded-lg border border-gray-700 shadow-xl">
        <h1 className="text-2xl font-bold mb-6">Admin: Manage Engineers</h1>
        
        {message && <div className="bg-blue-900/50 border border-blue-500 text-blue-200 p-3 rounded mb-4">{message}</div>}

        <form onSubmit={handleAddEngineer} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-1">Engineer Name</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="w-full bg-gray-900 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-blue-500" placeholder="e.g. Kojo Mensah" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Phone Number</label>
            <input type="text" required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full bg-gray-900 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-blue-500" placeholder="e.g. +233 24 000 0000" />
          </div>
          <div>
            <label className="block text-sm text-gray-400 mb-1">Specialty</label>
            <select value={specialty} onChange={(e) => setSpecialty(e.target.value)} className="w-full bg-gray-900 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-blue-500">
              <option value="Fiber">Fiber & FTTH</option>
              <option value="Routing">Routing & Switching</option>
              <option value="Wireless">Wireless & WISP</option>
            </select>
          </div>
          <button type="submit" className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded transition-colors">
            Save Engineer
          </button>
        </form>

        <button onClick={() => navigate('/dashboard')} className="mt-6 text-gray-400 hover:text-white w-full text-center transition-colors">
          &larr; Back to Dashboard
        </button>
      </div>
    </div>
  );
}
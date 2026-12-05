import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

export default function AdminSettings() {
  const [companyName, setCompanyName] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  
  // For MVP, we hardcode the tenant URL, but later we'll fetch it dynamically
  const API_URL = 'https://noc-api-es41.onrender.com/api/v1';

  useEffect(() => {
    // We'll add a GET /tenant/me endpoint later, for now we just set a placeholder
    setCompanyName('Apex Networks Ghana');
    setLoading(false);
  }, []);

  const handleSave = async () => {
    try {
      await axios.put(`${API_URL}/tenants/me`, 
        { company_name: companyName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Company settings saved!');
    } catch (err) {
      alert('Failed to save settings.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-2xl mx-auto bg-gray-800 p-6 rounded-lg border border-gray-700">
        <h1 className="text-2xl font-bold mb-6">Admin Settings</h1>
        
        <div className="mb-6">
          <label className="block text-sm text-gray-400 mb-2">Company Name</label>
          <input 
            type="text" 
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full bg-gray-900 border border-gray-600 rounded p-3 text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <button 
          onClick={handleSave}
          className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded font-medium"
        >
          Save Changes
        </button>

        <button 
          onClick={() => navigate('/dashboard')}
          className="ml-4 text-gray-400 hover:text-white"
        >
          Back to Dashboard
        </button>
      </div>
    </div>
  );
}
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login';
import Dashboard from './Dashboard';
import AdminSettings from './AdminSettings';
import EngineerDashboard from './EngineerDashboard'; 
import ClosedJobs from './ClosedJobs';
import EngineerHistory from './EngineerHistory';

function App() {
  const isAuthenticated = !!localStorage.getItem('token');

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route 
          key="dashboard" 
          path="/dashboard" 
          element={isAuthenticated ? <Dashboard /> : <Navigate to="/" />} 
        />
        <Route 
          path="/admin" 
          element={isAuthenticated ? <AdminSettings /> : <Navigate to="/" />} 
        />
        
        <Route 
          path="/engineer" 
          element={isAuthenticated ? <EngineerDashboard /> : <Navigate to="/" />} 
        />
        <Route path="/closed-jobs" element={isAuthenticated ? <ClosedJobs /> : <Navigate to="/" />} />
        <Route path="/engineer/history" element={isAuthenticated ? <EngineerHistory /> : <Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
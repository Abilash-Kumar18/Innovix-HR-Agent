import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { UserRole } from './types';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import HRDashboard from './pages/HRDashboard';
import EmployeeDashboard from './pages/EmployeeDashboard';

const getStoredAuth = () => {
  const userId = localStorage.getItem('current_user_id');
  const role = localStorage.getItem('user_role')?.toLowerCase();
  return { userId, role };
};

const ProtectedRoute: React.FC<{
  allowedRole: 'hr' | 'employee';
  children: React.ReactElement;
}> = ({ allowedRole, children }) => {
  const { userId, role } = getStoredAuth();
  if (!userId || !role) {
    return <Navigate to={`/login/${allowedRole}`} replace />;
  }
  if (role !== allowedRole) {
    return <Navigate to={`/${role === 'hr' ? 'hr' : 'employee'}/dashboard`} replace />;
  }
  return children;
};

const AppRoutes: React.FC = () => {
  const navigate = useNavigate();
  const { userId, role } = getStoredAuth();

  const handleLogout = () => {
    localStorage.removeItem('current_user_id');
    localStorage.removeItem('user_role');
    navigate('/', { replace: true });
  };

  const handleLoginSuccess = (selectedRole: UserRole) => {
    const target = selectedRole === UserRole.HR ? '/hr/dashboard' : '/employee/dashboard';
    navigate(target, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <Routes>
        {/* Landing / Role Selection */}
        <Route
          path="/"
          element={
            userId && role ? (
              <Navigate to={`/${role === 'hr' ? 'hr' : 'employee'}/dashboard`} replace />
            ) : (
              <LandingPage
                onSelectRole={(selectedRole) =>
                  navigate(selectedRole === UserRole.HR ? '/login/hr' : '/login/employee')
                }
              />
            )
          }
        />

        {/* Separate Login Routes */}
        <Route
          path="/login/hr"
          element={
            userId && role === 'hr' ? (
              <Navigate to="/hr/dashboard" replace />
            ) : (
              <LoginPage
                role={UserRole.HR}
                onLogin={() => handleLoginSuccess(UserRole.HR)}
                onBack={() => navigate('/')}
              />
            )
          }
        />
        <Route
          path="/login/employee"
          element={
            userId && role === 'employee' ? (
              <Navigate to="/employee/dashboard" replace />
            ) : (
              <LoginPage
                role={UserRole.EMPLOYEE}
                onLogin={() => handleLoginSuccess(UserRole.EMPLOYEE)}
                onBack={() => navigate('/')}
              />
            )
          }
        />

        {/* Protected HR Routes */}
        <Route path="/hr" element={<Navigate to="/hr/dashboard" replace />} />
        <Route
          path="/hr/:page"
          element={
            <ProtectedRoute allowedRole="hr">
              <HRDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        {/* Protected Employee Routes */}
        <Route path="/employee" element={<Navigate to="/employee/dashboard" replace />} />
        <Route
          path="/employee/:page"
          element={
            <ProtectedRoute allowedRole="employee">
              <EmployeeDashboard onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  );
};

const App: React.FC = () => (
  <BrowserRouter>
    <AppRoutes />
  </BrowserRouter>
);

export default App;

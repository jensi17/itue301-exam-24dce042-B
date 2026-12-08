import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// No token -> "/". If a role is required and the user lacks it -> /my-appointments.
export default function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = useAuth();
  if (!token) return <Navigate to="/" replace />;
  if (role && userRole !== role) return <Navigate to="/my-appointments" replace />;
  return children;
}

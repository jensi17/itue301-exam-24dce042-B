import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { token, user, role, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">+ MediSlot</Link>
      <div className="nav-links">
        {!token && <Link to="/">Login</Link>}
        {token && role === 'patient' && (
          <>
            <Link to="/book">Book Appointment</Link>
            <Link to="/my-appointments">My Appointments</Link>
          </>
        )}
        {token && role === 'doctor' && (
          <>
            <Link to="/my-appointments">My Appointments</Link>
            <Link to="/doctor">Doctor Panel</Link>
          </>
        )}
        {token && (
          <>
            <span className="nav-user">{user?.name} ({role})</span>
            <button className="btn btn-outline" onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </nav>
  );
}

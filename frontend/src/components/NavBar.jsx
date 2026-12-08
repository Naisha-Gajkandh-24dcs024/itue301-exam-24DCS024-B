import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const NavBar = () => {
  const { user, token, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link
          to={token ? (role === 'doctor' ? '/doctor' : '/dashboard') : '/'}
          className="brand-link"
        >
          <span className="brand-mark" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </span>
          <span>MediSlot</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          {!token && (
            <Link to="/" className={isActive('/')}>
              Sign In
            </Link>
          )}
          {token && role === 'patient' && (
            <>
              <Link to="/dashboard" className={isActive('/dashboard')}>
                Dashboard
              </Link>
              <Link to="/book" className={isActive('/book')}>
                Book Appointment
              </Link>
              <Link to="/my-appointments" className={isActive('/my-appointments')}>
                My Appointments
              </Link>
              <Link to="/health-records" className={isActive('/health-records')}>
                My Health Records
              </Link>
            </>
          )}
          {token && role === 'doctor' && (
            <Link to="/doctor" className={isActive('/doctor')}>
              Doctor Panel
            </Link>
          )}
        </nav>

        {token && (
          <div className="nav-user">
            <NotificationBell />
            <span style={{ fontSize: '0.86rem', color: 'var(--charcoal-muted)' }}>
              {user?.name}
            </span>
            <span className="role-pill">{role}</span>
            <button type="button" className="btn btn-outline" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default NavBar;

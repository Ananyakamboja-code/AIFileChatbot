import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const handleLogout = async () => {
    await logout();
    toast.info('You have been logged out');
    navigate('/login');
  };

  return (
    <header className="navbar">
      <button
        className="icon-btn hamburger"
        onClick={onToggleSidebar}
        aria-label="Toggle navigation"
      >
        ☰
      </button>
      <div className="navbar-title">AI File Chatbot</div>
      <div className="navbar-right">
        <div className="navbar-user">
          {user?.profileImage ? (
            <img src={user.profileImage} alt="" className="avatar" />
          ) : (
            <span className="avatar avatar-fallback">
              {user?.name?.[0]?.toUpperCase() || 'U'}
            </span>
          )}
          <span className="navbar-username">{user?.name}</span>
        </div>
        <button className="btn btn-ghost" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}

import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">🚀</div>
          <span className="sidebar-logo-name">ProjectFlow</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="sidebar-section-label">Navigation</div>

        <NavLink
          to="/dashboard"
          className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          id="nav-dashboard"
        >
          <span className="item-icon">🏠</span>
          Dashboard
        </NavLink>

        <NavLink
          to="/projects"
          className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
          id="nav-projects"
        >
          <span className="item-icon">📁</span>
          My Projects
        </NavLink>
      </nav>

      <div className="sidebar-user">
        <div className="sidebar-user-avatar">{initials}</div>
        <div className="sidebar-user-info">
          <div className="sidebar-user-name">{user?.name || 'User'}</div>
          <div className="sidebar-user-role">{user?.email || ''}</div>
        </div>
        <button
          className="sidebar-logout-btn"
          onClick={handleLogout}
          title="Logout"
          id="btn-logout"
        >
          ⏻
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;

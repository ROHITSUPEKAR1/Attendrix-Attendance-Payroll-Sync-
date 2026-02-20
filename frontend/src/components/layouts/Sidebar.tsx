import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

export default function Sidebar() {
    const { user, logout, isAdmin, isManager } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const initials = user?.name
        ? user.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
        : 'U';

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="sidebar-logo">EA</div>
                <div className="sidebar-brand">
                    <span className="sidebar-brand-name">Easy Attendance</span>
                    <span className="sidebar-brand-sub">Salary Sync</span>
                </div>
            </div>

            <nav className="sidebar-nav">
                <div className="sidebar-section-label">Main</div>
                {isAdmin ? (
                    <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="icon">📊</span> Dashboard
                    </NavLink>
                ) : (
                    <NavLink to="/my-dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="icon">📊</span> My Dashboard
                    </NavLink>
                )}

                {isManager && (
                    <>
                        <div className="sidebar-section-label">Management</div>
                        <NavLink to="/employees" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon">👥</span> Employees
                        </NavLink>
                    </>
                )}

                <div className="sidebar-section-label">Tracker</div>
                <NavLink to="/attendance" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                    <span className="icon">⏰</span> Attendance
                </NavLink>
                <NavLink to="/leaves" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                    <span className="icon">📅</span> Leaves
                </NavLink>

                {isAdmin && (
                    <>
                        <NavLink to="/holidays" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon">🎉</span> Holidays
                        </NavLink>

                        <div className="sidebar-section-label">Finance</div>
                        <NavLink to="/payroll" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon">💰</span> Payroll
                        </NavLink>
                    </>
                )}

                {isManager && (
                    <>
                        <div className="sidebar-section-label">Analytics</div>
                        <NavLink to="/reports" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon">📈</span> Reports
                        </NavLink>
                    </>
                )}

                {isAdmin && (
                    <>
                        <div className="sidebar-section-label">System</div>
                        <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                            <span className="icon">⚙️</span> Settings
                        </NavLink>
                    </>
                )}
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <div className="sidebar-avatar">{initials}</div>
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{user?.name || 'User'}</div>
                        <div className="sidebar-user-role">{user?.role?.replace('_', ' ')}</div>
                    </div>
                    <button className="sidebar-logout" onClick={handleLogout} title="Logout">⏻</button>
                </div>
            </div>
        </aside>
    );
}

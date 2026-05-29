import { Link, useNavigate } from 'react-router-dom';
import { Shield, Menu, X, Plus, Sun, Moon } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useThemeStore } from '../../store/themeStore';
import Button from '../ui/Button';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Nearby Issues', to: '/nearby' },
    { label: 'Health Score', to: '/health-score' },
    { label: 'Leaderboard', to: '/leaderboard' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="bg-white border-b border-surface-border sticky top-0 z-40 dark:bg-gray-900 dark:border-gray-700">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary-700 rounded-lg flex items-center justify-center">
              <Shield size={18} className="text-white" />
            </div>
            <span className="text-xl font-display font-bold text-primary-800 dark:text-white">CIVFIX</span>
          </Link>

          <div className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="text-sm font-medium text-gray-600 hover:text-primary-700 transition-colors dark:text-gray-300 dark:hover:text-primary-400"
              >
                {item.label}
              </Link>
            ))}
            {isAuthenticated && (
              <Link to="/my-complaints" className="text-sm font-medium text-gray-600 hover:text-primary-700 transition-colors dark:text-gray-300 dark:hover:text-primary-400">
                My Complaints
              </Link>
            )}
          </div>

          <div className="hidden md:flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors dark:text-gray-400 dark:hover:bg-gray-800"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {isAuthenticated ? (
              <>
                <Link to="/report">
                  <Button variant="accent" size="sm" icon={Plus}>Report Issue</Button>
                </Link>
                {(user?.role === 'admin' || user?.role === 'department_officer') && (
                  <Link to="/admin">
                    <Button variant="outline" size="sm">Admin Panel</Button>
                  </Link>
                )}
                <div className="flex items-center gap-2 ml-2">
                  <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center dark:bg-primary-800">
                    <span className="text-sm font-medium text-primary-700 dark:text-primary-300">
                      {user?.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                  <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300">
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">Login</Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">Sign Up</Button>
                </Link>
              </>
            )}
          </div>

          <button className="md:hidden p-2 dark:text-gray-300" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-surface-border py-4 space-y-2 dark:border-gray-700">
            {navItems.map((item) => (
              <Link key={item.to} to={item.to} className="block px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg dark:text-gray-300 dark:hover:bg-gray-800" onClick={() => setMobileOpen(false)}>
                {item.label}
              </Link>
            ))}
            {isAuthenticated && (
              <>
                <Link to="/my-complaints" className="block px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg dark:text-gray-300 dark:hover:bg-gray-800" onClick={() => setMobileOpen(false)}>My Complaints</Link>
                <Link to="/report" className="block px-3 py-2" onClick={() => setMobileOpen(false)}>
                  <Button variant="accent" size="sm" className="w-full" icon={Plus}>Report Issue</Button>
                </Link>
                <button onClick={() => { handleLogout(); setMobileOpen(false); }} className="block w-full text-left px-3 py-2 text-sm text-gray-500 dark:text-gray-400">Logout</button>
              </>
            )}
            {!isAuthenticated && (
              <div className="flex gap-2 px-3 pt-2">
                <Link to="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">Login</Button>
                </Link>
                <Link to="/register" className="flex-1" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" size="sm" className="w-full">Sign Up</Button>
                </Link>
              </div>
            )}
            {/* Mobile Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="flex items-center gap-2 w-full px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg dark:text-gray-300 dark:hover:bg-gray-800"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
              {isDark ? 'Light Mode' : 'Dark Mode'}
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
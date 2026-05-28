import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  LayoutDashboard, FileText, Map, BarChart3, Building2,
  Heart, LogOut, ChevronLeft, ChevronRight, Shield,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

const menuItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin' },
  { label: 'All Complaints', icon: FileText, to: '/admin/complaints' },
  { label: 'Issue Map', icon: Map, to: '/admin/map' },
  { label: 'Analytics', icon: BarChart3, to: '/admin/analytics' },
  { label: 'Departments', icon: Building2, to: '/admin/departments' },
  { label: 'Health Score', icon: Heart, to: '/admin/health-score' },
];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside
      className={`fixed top-0 left-0 h-screen bg-primary-900 text-white z-50 transition-all duration-300 flex flex-col ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div className="flex items-center gap-2 px-4 h-16 border-b border-primary-700">
        <div className="w-8 h-8 bg-accent-500 rounded-lg flex items-center justify-center flex-shrink-0">
          <Shield size={18} className="text-white" />
        </div>
        {!collapsed && <span className="text-lg font-display font-bold">CIVFIX Admin</span>}
      </div>

      <nav className="flex-1 py-4 sidebar-scroll">
        {menuItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/admin'}
            className={({ isActive }) =>
              `flex items-center gap-3 mx-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-primary-700 text-white border-l-[3px] border-accent-500'
                  : 'text-gray-300 hover:bg-primary-800 hover:text-white'
              }`
            }
          >
            <item.icon size={20} className="flex-shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-primary-700 p-3">
        {!collapsed && user && (
          <div className="flex items-center gap-3 mb-3 px-2">
            <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-medium">{user.name?.charAt(0)?.toUpperCase()}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{user.name}</p>
              <p className="text-xs text-gray-400 truncate">{user.role}</p>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 px-3 py-2 text-sm text-gray-300 hover:text-white hover:bg-primary-800 rounded-lg transition-colors w-full"
          >
            <LogOut size={18} />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </div>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-20 w-6 h-6 bg-primary-700 border border-primary-600 rounded-full flex items-center justify-center hover:bg-primary-600 transition-colors"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}

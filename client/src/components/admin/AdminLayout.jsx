import React, { useState } from 'react';
import { Link, NavLink, Navigate, Outlet } from 'react-router-dom';
import {
  ExternalLink,
  FileText,
  FolderKanban,
  Home,
  Image,
  LayoutDashboard,
  ListTree,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Paintbrush,
  Settings,
  UserCheck,
  Users,
  X,
  Youtube,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/posts', label: 'Posts & Pages', icon: FileText },
  { to: '/admin/categories', label: 'Categories', icon: FolderKanban },
  { to: '/admin/frontpage', label: 'Front Page & Theme', icon: Paintbrush },
  { to: '/admin/menus', label: 'Menus', icon: ListTree },
  { to: '/admin/mailing', label: 'Mailing & WhatsApp', icon: Mail },
  { to: '/admin/crm', label: 'CRM Leads', icon: Users },
  { to: '/admin/comments', label: 'Comments', icon: MessageSquare },
  { to: '/admin/resume', label: 'Resume', icon: UserCheck },
  { to: '/admin/videos', label: 'YouTube Hub', icon: Youtube },
  { to: '/admin/media', label: 'Media Library', icon: Image },
  { to: '/admin/settings', label: 'Settings & AdSense', icon: Settings },
];

export default function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-slate-400">Verifying session...</div>;
  }
  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200">
      <div className="p-5 border-b border-slate-800 flex items-center justify-between">
        <Link to="/admin" onClick={() => setDrawerOpen(false)} className="font-bold text-white tracking-tight flex items-center gap-2">
          <Home className="w-4 h-4 text-blue-400" /> ThinkPress CMS
        </Link>
        <div className="flex items-center gap-2">
          <a href="/" target="_blank" rel="noreferrer" title="View Live Site" className="text-slate-400 hover:text-white p-1">
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white p-1"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setDrawerOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                isActive ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            <Icon className="w-4 h-4 shrink-0" /> {label}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-white truncate">{user.name}</div>
          <div className="text-[11px] text-slate-400 truncate">{user.email}</div>
        </div>
        <button
          onClick={logout}
          title="Sign Out"
          className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Mobile / Tablet Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 -ml-2 rounded-lg hover:bg-slate-800"
            aria-label="Open admin menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link to="/admin" className="font-bold text-sm tracking-tight">ThinkPress Admin</Link>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="text-xs text-slate-300 hover:text-white inline-flex items-center gap-1">
          Live Site <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10">{sidebarContent}</aside>
        </div>
      )}

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-x-clip">
        <Outlet />
      </main>
    </div>
  );
}

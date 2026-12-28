import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardCheck,
  FileText,
  FolderGit2,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Repeat,
  ShieldCheck,
  Sun,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiRequest } from '../services/api';
import { NotificationItem } from '../types';

interface NavEntry {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const DashboardLayout: React.FC<{
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(() => {
    apiRequest<NotificationItem[]>('/auth/notifications')
      .then(setNotifications)
      .catch(() => {});
  }, [location.pathname]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const markRead = async (n: NotificationItem) => {
    try {
      await apiRequest(`/auth/notifications/${n.id}/read`, { method: 'POST' });
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
    } catch {
      // ignore
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const studentNav: NavEntry[] = [
    { label: 'Overview', to: '/dashboard', icon: LayoutDashboard },
    { label: 'Skill Assessment', to: '/assessment', icon: ClipboardCheck },
    { label: 'Practical Projects', to: '/projects', icon: FolderGit2 },
    { label: 'Skill Swap', to: '/skill-swap', icon: Repeat },
    { label: 'AI Team Lab', to: '/team-lab', icon: Users },
    { label: 'Smart Job Matches', to: '/jobs', icon: Briefcase },
    { label: 'AI Resume Builder', to: '/resume', icon: FileText },
    { label: 'Interview Prep', to: '/interview', icon: MessageSquare },
    { label: 'Learning Hub', to: '/learning', icon: BookOpen },
    { label: 'Career Progress', to: '/career-progress', icon: TrendingUp },
    { label: 'Career Outcomes', to: '/career-success', icon: Award },
    { label: 'Support Centre', to: '/support', icon: HelpCircle },
  ];

  const employerNav: NavEntry[] = [
    { label: 'Employer Hub', to: '/employer', icon: Building2 },
    { label: 'Career Outcomes', to: '/career-success', icon: BarChart3 },
    { label: 'Support Centre', to: '/support', icon: HelpCircle },
  ];

  const adminNav: NavEntry[] = [
    { label: 'Admin Console', to: '/admin', icon: ShieldCheck },
    { label: 'Student Preview', to: '/dashboard', icon: UserCheck },
    { label: 'Employer Preview', to: '/employer', icon: Building2 },
    { label: 'Career Outcomes', to: '/career-success', icon: BarChart3 },
    { label: 'Support Centre', to: '/support', icon: HelpCircle },
  ];

  const navLinks =
    user?.role === 'admin' ? adminNav : user?.role === 'employer' ? employerNav : studentNav;

  const handleLogout = () => {
    logout();
    navigate('/auth?mode=login');
  };

  const SidebarContent = () => (
    <div className="flex h-full flex-col justify-between bg-[#101828] px-3.5 py-5 text-slate-200">
      <div>
        <div className="mb-6 flex items-center justify-between px-2">
          <Link to="/">
            <Logo darkText={false} />
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mb-4 px-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#22D3EE]">
            {user?.role} workspace
          </span>
        </div>

        <nav className="space-y-1">
          {navLinks.map((item) => {
            const active = location.pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-[#0D9488] text-white shadow-sm'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 pt-4">
        <div className="mb-3 rounded-xl bg-white/5 px-3 py-2.5">
          <p className="truncate text-sm font-semibold text-white">{user?.full_name}</p>
          <p className="truncate text-xs text-slate-400">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-300 transition hover:bg-rose-500/10"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] dark:bg-[#090D16]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-10 w-64 max-w-[80vw]">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 px-4 py-3.5 backdrop-blur-md dark:border-slate-800 dark:bg-[#0F172A]/90 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setSidebarOpen(true)}
                aria-label="Open sidebar"
                className="rounded-lg border border-slate-200 p-2 text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-bold text-[#101828] dark:text-white sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <div className="relative">
                <button
                  onClick={() => setNotifOpen(!notifOpen)}
                  aria-label="Notifications"
                  className="relative rounded-xl border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#0D9488] text-[10px] font-bold text-white">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
                    <div className="mb-2 flex items-center justify-between px-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Notifications
                      </span>
                      <span className="text-xs text-[#0D9488]">{unreadCount} unread</span>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-4 text-center text-xs text-slate-500">No notifications yet.</p>
                    ) : (
                      <div className="max-h-64 space-y-1.5 overflow-y-auto">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            onClick={() => markRead(n)}
                            className={`w-full rounded-xl p-2.5 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800 ${
                              !n.is_read ? 'bg-teal-50/60 dark:bg-teal-950/30' : ''
                            }`}
                          >
                            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                              {n.title}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {n.message}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
};

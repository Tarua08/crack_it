import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useApp } from '@/contexts/AppContext';
import {
  Menu,
  Bell,
  Flame,
  Sun,
  Moon,
  User,
  Settings,
  LogOut,
  ChevronDown,
  CreditCard,
  Search,
} from 'lucide-react';

export default function Topbar() {
  const { user, logout } = useAuth();
  const { toggleSidebar, theme, toggleTheme } = useApp();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const notificationsRef = useRef(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
    navigate('/login');
  };

  // Extract initials from user name
  const getInitials = (name) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-surface-200 dark:border-surface-700 bg-white/80 dark:bg-surface-900/80 backdrop-blur-md px-4 sm:px-6">
      {/* Mobile menu button */}
      <button
        onClick={toggleSidebar}
        className="lg:hidden p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 dark:text-surface-400"
        aria-label="Toggle sidebar"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Desktop collapse button */}
      <button
        onClick={toggleSidebar}
        className="hidden lg:flex p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 dark:text-surface-400"
        aria-label="Toggle sidebar"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Search bar */}
      <div className="hidden sm:flex flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 dark:text-surface-500" />
          <input
            type="text"
            placeholder="Search problems, topics..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-surface-100 dark:bg-surface-800 rounded-lg
                       text-surface-900 dark:text-surface-100
                       placeholder:text-surface-400 dark:placeholder:text-surface-500
                       border border-transparent
                       focus:border-primary-300 dark:focus:border-primary-600
                       focus:bg-white dark:focus:bg-surface-700
                       focus:outline-none focus:ring-2 focus:ring-primary-500/20
                       transition-all duration-200"
          />
          <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center px-1.5 py-0.5 text-2xs text-surface-400 dark:text-surface-500 bg-surface-200 dark:bg-surface-700 rounded font-mono">
            /
          </kbd>
        </div>
      </div>

      <div className="flex-1 sm:flex-none" />

      {/* Right side actions */}
      <div className="flex items-center gap-2">
        {/* Streak display */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/50">
          <Flame className="w-4 h-4 text-orange-500" />
          <span className="text-sm font-semibold text-orange-600 dark:text-orange-400">
            7
          </span>
          <span className="text-xs text-orange-500 dark:text-orange-400/70">day streak</span>
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 dark:text-surface-400 transition-colors"
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </button>

        {/* Notifications */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="relative p-2 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 dark:text-surface-400 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {/* Notification badge */}
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white dark:ring-surface-900" />
          </button>

          {/* Notifications dropdown */}
          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 shadow-lg animate-slide-down">
              <div className="p-4 border-b border-surface-200 dark:border-surface-700">
                <h3 className="text-sm font-semibold text-surface-900 dark:text-white">
                  Notifications
                </h3>
              </div>
              <div className="max-h-72 overflow-y-auto">
                <NotificationItem
                  title="New problem added"
                  message="Check out 'Merge K Sorted Lists' - a new hard problem."
                  time="2h ago"
                  unread
                />
                <NotificationItem
                  title="Streak milestone!"
                  message="You've maintained a 7-day streak. Keep it up!"
                  time="1d ago"
                />
                <NotificationItem
                  title="Study plan reminder"
                  message="You have 3 problems to complete today."
                  time="1d ago"
                />
              </div>
              <div className="p-3 border-t border-surface-200 dark:border-surface-700">
                <button className="w-full text-center text-sm text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300 font-medium">
                  View all notifications
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User avatar dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors"
            aria-label="User menu"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'User'}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-surface-200 dark:ring-surface-600"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center ring-2 ring-surface-200 dark:ring-surface-600">
                <span className="text-xs font-semibold text-white">
                  {getInitials(user?.displayName)}
                </span>
              </div>
            )}
            <div className="hidden md:block text-left">
              <p className="text-sm font-medium text-surface-700 dark:text-surface-200 truncate max-w-[120px]">
                {user?.displayName || 'User'}
              </p>
            </div>
            <ChevronDown className="hidden md:block w-4 h-4 text-surface-400" />
          </button>

          {/* User dropdown menu */}
          {dropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 shadow-lg animate-slide-down">
              {/* User info */}
              <div className="p-3 border-b border-surface-200 dark:border-surface-700">
                <p className="text-sm font-medium text-surface-900 dark:text-white truncate">
                  {user?.displayName || 'User'}
                </p>
                <p className="text-xs text-surface-500 dark:text-surface-400 truncate">
                  {user?.email}
                </p>
              </div>

              <div className="p-1.5">
                <DropdownItem
                  icon={User}
                  label="Profile"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/profile');
                  }}
                />
                <DropdownItem
                  icon={CreditCard}
                  label="Pricing & Plans"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/pricing');
                  }}
                />
                <DropdownItem
                  icon={Settings}
                  label="Settings"
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/profile');
                  }}
                />
              </div>

              <div className="p-1.5 border-t border-surface-200 dark:border-surface-700">
                <DropdownItem
                  icon={LogOut}
                  label="Log out"
                  onClick={handleLogout}
                  danger
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function DropdownItem({ icon: Icon, label, onClick, danger = false }) {
  return (
    <button
      onClick={onClick}
      className={`
        w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm
        transition-colors duration-150
        ${danger
          ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30'
          : 'text-surface-700 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-700'
        }
      `}
    >
      <Icon className="w-4 h-4" />
      <span>{label}</span>
    </button>
  );
}

function NotificationItem({ title, message, time, unread = false }) {
  return (
    <div
      className={`
        px-4 py-3 hover:bg-surface-50 dark:hover:bg-surface-750 cursor-pointer
        transition-colors duration-150
        ${unread ? 'bg-primary-50/50 dark:bg-primary-950/20' : ''}
      `}
    >
      <div className="flex items-start gap-3">
        {unread && (
          <div className="mt-1.5 w-2 h-2 rounded-full bg-primary-500 flex-shrink-0" />
        )}
        <div className={`flex-1 min-w-0 ${!unread ? 'ml-5' : ''}`}>
          <p className="text-sm font-medium text-surface-900 dark:text-white">
            {title}
          </p>
          <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5 line-clamp-2">
            {message}
          </p>
          <p className="text-2xs text-surface-400 dark:text-surface-500 mt-1">
            {time}
          </p>
        </div>
      </div>
    </div>
  );
}

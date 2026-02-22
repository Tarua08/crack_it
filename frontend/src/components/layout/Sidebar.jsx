import { NavLink, useLocation } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import {
  LayoutDashboard,
  Code2,
  Building2,
  CalendarDays,
  Bot,
  Video,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
} from 'lucide-react';

const navigationItems = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: LayoutDashboard,
    description: 'Overview & progress',
  },
  {
    name: 'Problems',
    href: '/problems',
    icon: Code2,
    description: 'Practice problems',
  },
  {
    name: 'Company Prep',
    href: '/company-prep',
    icon: Building2,
    description: 'Company-specific prep',
  },
  {
    name: 'Study Plan',
    href: '/study-plan',
    icon: CalendarDays,
    description: 'Personalized plans',
  },
  {
    name: 'AI Tutor',
    href: '/ai-tutor',
    icon: Bot,
    description: 'Chat with AI',
    badge: 'AI',
  },
  {
    name: 'Mock Interview',
    href: '/mock-interview',
    icon: Video,
    description: 'Practice interviews',
    badge: 'Pro',
  },
];

export default function Sidebar() {
  const { sidebarOpen, toggleSidebar } = useApp();
  const location = useLocation();

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={toggleSidebar}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed inset-y-0 left-0 z-50
          flex flex-col
          bg-white dark:bg-surface-900
          border-r border-surface-200 dark:border-surface-700
          transition-all duration-300 ease-in-out
          lg:static lg:z-auto
          ${sidebarOpen ? 'w-64 translate-x-0' : 'w-0 -translate-x-full lg:w-20 lg:translate-x-0'}
        `}
      >
        {/* Logo area */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-surface-200 dark:border-surface-700">
          <div className={`flex items-center gap-2.5 overflow-hidden ${!sidebarOpen && 'lg:justify-center'}`}>
            <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-primary-500 to-accent-500 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            {sidebarOpen && (
              <span className="text-lg font-bold text-surface-900 dark:text-white whitespace-nowrap">
                CrackIt <span className="text-primary-600 dark:text-primary-400">AI</span>
              </span>
            )}
          </div>

          {/* Close button for mobile */}
          <button
            onClick={toggleSidebar}
            className="lg:hidden p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Collapse button for desktop */}
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex p-1.5 rounded-lg hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500"
            aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navigationItems.map((item) => {
            const isActive = location.pathname === item.href ||
              (item.href !== '/dashboard' && location.pathname.startsWith(item.href));

            return (
              <NavLink
                key={item.name}
                to={item.href}
                onClick={() => {
                  if (window.innerWidth < 1024) toggleSidebar();
                }}
                className={`
                  group flex items-center gap-3 px-3 py-2.5 rounded-lg
                  transition-all duration-200
                  ${isActive
                    ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-primary-300 font-medium'
                    : 'text-surface-600 dark:text-surface-400 hover:bg-surface-100 dark:hover:bg-surface-800 hover:text-surface-900 dark:hover:text-surface-200'
                  }
                  ${!sidebarOpen && 'lg:justify-center lg:px-2'}
                `}
                title={!sidebarOpen ? item.name : undefined}
              >
                <item.icon
                  className={`
                    w-5 h-5 flex-shrink-0
                    ${isActive
                      ? 'text-primary-600 dark:text-primary-400'
                      : 'text-surface-400 dark:text-surface-500 group-hover:text-surface-600 dark:group-hover:text-surface-300'
                    }
                  `}
                />
                {sidebarOpen && (
                  <>
                    <div className="flex-1 min-w-0">
                      <span className="block text-sm truncate">{item.name}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`
                          px-1.5 py-0.5 text-2xs font-semibold rounded-md
                          ${item.badge === 'AI'
                            ? 'bg-gradient-to-r from-primary-500 to-accent-500 text-white'
                            : 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300'
                          }
                        `}
                      >
                        {item.badge}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom section: streak/tip */}
        {sidebarOpen && (
          <div className="p-4 border-t border-surface-200 dark:border-surface-700">
            <div className="rounded-lg bg-gradient-to-br from-primary-50 to-accent-50 dark:from-primary-950/30 dark:to-accent-950/30 p-3">
              <p className="text-xs font-medium text-primary-700 dark:text-primary-300">
                Daily Tip
              </p>
              <p className="mt-1 text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
                Consistency beats intensity. Solve 2-3 problems daily for the best results.
              </p>
            </div>
          </div>
        )}
      </aside>
    </>
  );
}

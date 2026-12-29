import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bell, CalendarDays, Compass, Home, LayoutDashboard, Monitor, Moon, Search, Sun, User, Users, WifiOff, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useApp } from './useApp';
import { AppLogo } from '../components/EntityLogo';
import { PullToRefresh } from '../components/PullToRefresh';
import { SearchSheet } from '../components/SearchSheet';
import { Button } from '../components/ui/Primitives';
import { useToastMotion } from '../lib/animations';
import { resolveActivePageWorld } from '../lib/pageTheme';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  end?: boolean;
  activeClass: string;
  pillClass: string;
}

export function Layout() {
  const {
    isManager,
    unreadCount,
    themeMode,
    darkMode,
    cycleThemeMode,
    toast,
    clearToast,
    notificationPromptOpen,
    dismissNotificationPrompt,
    refreshData,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const navType = useNavigationType();
  const toastRef = useRef<HTMLDivElement | null>(null);
  const toastVisible = Boolean(toast && !notificationPromptOpen);
  const activeWorld = resolveActivePageWorld(location.pathname);
  const isHome = location.pathname === '/';
  const [searchOpen, setSearchOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  useToastMotion(toastRef, toastVisible);

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Scroll to top on forward navigation, preserve position on Back (POP)
  useEffect(() => {
    if (navType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname, navType]);

  // Listen for native Android back button fallback when SPA history is empty
  useEffect(() => {
    const onGoHome = () => navigate('/', { replace: true });
    window.addEventListener('juet-go-home', onGoHome);
    return () => window.removeEventListener('juet-go-home', onGoHome);
  }, [navigate]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  // Keep mobile status bar / browser theme-color synced with the active themed world
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) return;
    meta.setAttribute('content', activeWorld ? activeWorld.pageBg : darkMode ? '#141311' : '#1b4d3e');
  }, [activeWorld, darkMode]);

  const navItems: NavItem[] = [
    {
      to: '/',
      label: 'Home',
      icon: Home,
      end: true,
      activeClass: 'text-[#1b4d3e] dark:text-[#78be9f]',
      pillClass: 'bg-[#1b4d3e]/12 dark:bg-[#52997c]/22',
    },
    {
      to: '/events',
      label: 'Events',
      icon: CalendarDays,
      activeClass: 'text-[#a33f1e] dark:text-[#eb9472]',
      pillClass: 'bg-[#b84a27]/12 dark:bg-[#e07b55]/22',
    },
    {
      to: '/clubs',
      label: 'Clubs',
      icon: Users,
      activeClass: 'text-[#1b5251] dark:text-[#7bc0bd]',
      pillClass: 'bg-[#215e5d]/12 dark:bg-[#5ea8a5]/22',
    },
    {
      to: '/me',
      label: 'Me',
      icon: User,
      activeClass: 'text-[#7a2238] dark:text-[#e18da2]',
      pillClass: 'bg-[#7a2238]/12 dark:bg-[#c9617a]/22',
    },
  ];

  if (isManager) {
    navItems.push({
      to: '/manage',
      label: 'Manage',
      icon: LayoutDashboard,
      activeClass: 'text-[#966510] dark:text-[#e8c36c]',
      pillClass: 'bg-[#c2841f]/15 dark:bg-[#e2b04b]/22',
    });
  }

  const hideBottomBar = location.pathname === '/onboarding';

  return (
    <div
      className={`min-h-screen overflow-x-hidden transition-colors duration-300 ${
        activeWorld
          ? activeWorld.pageClass
          : 'text-slate-900 dark:text-slate-100'
      }`}
      style={activeWorld ? { color: activeWorld.textPrimary } : undefined}
    >
      {/* Glass mobile-first top bar on 8pt grid (h-16 = 64px) */}
      <header
        className={`safe-top sticky top-0 z-30 border-b transition-colors duration-300 ${
          activeWorld ? 'backdrop-blur' : 'glass-chrome'
        }`}
        style={
          activeWorld
            ? { backgroundColor: activeWorld.chromeBg, borderColor: activeWorld.chromeBorder }
            : undefined
        }
      >
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            {!isHome ? (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className={`-ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                  activeWorld
                    ? 'hover:bg-white/10'
                    : 'text-slate-800 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800'
                }`}
                style={activeWorld ? { color: activeWorld.accent } : undefined}
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
            <Link to="/" className="flex min-h-10 min-w-0 items-center gap-2">
              <AppLogo size={32} />
              <span className="min-w-0 leading-tight">
                <span className="font-editorial block truncate text-base font-bold leading-none tracking-tight sm:text-lg">
                  JUET Connect
                </span>
                <span
                  className={`font-ui mt-0.5 block truncate text-[10px] font-medium uppercase tracking-wider ${
                    activeWorld ? '' : 'text-slate-500 dark:text-slate-400'
                  }`}
                  style={activeWorld ? { color: activeWorld.textMuted } : undefined}
                >
                  Campus Hub
                </span>
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-0.5">
            {location.pathname !== '/onboarding' ? (
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Search campus"
                className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                  activeWorld
                    ? 'hover:bg-white/10'
                    : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
                style={activeWorld ? { color: activeWorld.textPrimary } : undefined}
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={cycleThemeMode}
              aria-label={`Theme: ${themeMode === 'system' ? 'System' : themeMode === 'dark' ? 'Dark' : 'Light'} (tap to switch)`}
              title={`Theme: ${themeMode === 'system' ? 'Follow phone' : themeMode}`}
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                activeWorld
                  ? 'hover:bg-white/10'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
              style={activeWorld ? { color: activeWorld.accent } : undefined}
            >
              {themeMode === 'system' ? (
                <Monitor className="h-5 w-5" />
              ) : darkMode ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            <Link
              to="/notifications"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                activeWorld
                  ? 'hover:bg-white/10'
                  : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
              style={activeWorld ? { color: activeWorld.textPrimary } : undefined}
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
              {unreadCount > 0 ? (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#b84a27] px-1 text-[10px] font-bold text-white shadow-sm">
                  {unreadCount}
                </span>
              ) : null}
            </Link>
          </div>
        </div>
      </header>

      {/* Offline read-only indicator */}
      {!isOnline ? (
        <div
          role="status"
          className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-950 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-100"
        >
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            You are offline — showing saved campus data (read-only).
          </span>
        </div>
      ) : null}

      {/* Main content on 8pt grid with pull-to-refresh */}
      <PullToRefresh onRefresh={refreshData}>
        <main className="mx-auto w-full max-w-3xl px-4 pb-8 pt-4 sm:pt-6">
          <Outlet />
        </main>
      </PullToRefresh>

      {/* Footer (96px bottom clearance above glass bottom navbar) */}
      <footer
        className={`mx-auto max-w-3xl border-t px-4 pt-6 type-caption ${hideBottomBar ? 'pb-8' : 'pb-24'} ${
          activeWorld ? '' : 'border-slate-200/80 text-slate-500 dark:border-slate-800/80 dark:text-slate-400'
        }`}
        style={
          activeWorld
            ? { borderColor: activeWorld.chromeBorder, color: activeWorld.textMuted }
            : undefined
        }
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>JUET Connect — campus clubs, fests and notices.</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link to="/archive" className="underline-offset-2 hover:underline">
              Archive
            </Link>
            <Link to="/privacy" className="underline-offset-2 hover:underline">
              Privacy
            </Link>
            <Link to="/terms" className="underline-offset-2 hover:underline">
              Terms
            </Link>
            <Link to="/delete-account" className="underline-offset-2 hover:underline">
              Delete account
            </Link>
          </div>
        </div>
      </footer>

      {/* Layered glass bottom navigation bar on 8pt grid (min-h-16 = 64px) */}
      {!hideBottomBar ? (
        <nav
          aria-label="Main navigation"
          className={`safe-bottom fixed inset-x-0 bottom-0 z-30 border-t transition-colors duration-300 ${
            activeWorld ? 'backdrop-blur' : 'glass-chrome'
          }`}
          style={
            activeWorld
              ? { backgroundColor: activeWorld.chromeBg, borderColor: activeWorld.chromeBorder }
              : undefined
          }
        >
          <div
            className={`mx-auto grid max-w-3xl ${
              navItems.length === 5 ? 'grid-cols-5' : 'grid-cols-4'
            }`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `font-ui relative flex min-h-16 flex-col items-center justify-center gap-1 px-2 text-[11px] font-semibold tracking-tight transition-colors active:scale-95 ${
                      activeWorld
                        ? ''
                        : isActive
                          ? item.activeClass
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`
                  }
                  style={({ isActive }) =>
                    activeWorld
                      ? { color: isActive ? activeWorld.accent : activeWorld.textMuted }
                      : undefined
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span
                        className={`inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                          isActive && !activeWorld ? item.pillClass : ''
                        }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </div>
        </nav>
      ) : null}

      <SearchSheet open={searchOpen} onClose={() => setSearchOpen(false)} />
      {/* Notification permission prompt (shown after first join/registration) */}
      {notificationPromptOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="notif-prompt-title"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <h2 id="notif-prompt-title" className="text-lg font-bold text-slate-900 dark:text-slate-50">
              Get updates for what you joined?
            </h2>
            <p className="mt-2 text-base text-slate-600 dark:text-slate-300">
              We only send alerts for your clubs, event changes, payment updates, and a reminder one day before.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Button onClick={() => dismissNotificationPrompt(true)}>Turn on alerts</Button>
              <Button variant="secondary" onClick={() => dismissNotificationPrompt(false)}>
                Not now
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Toast (hidden while modal is open so it never overlaps buttons) */}
      {toastVisible ? (
        <div className="pointer-events-none fixed inset-x-4 bottom-24 z-40 flex justify-center">
          <div
            ref={toastRef}
            role="status"
            aria-live="polite"
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-xl dark:bg-slate-100 dark:text-slate-900"
          >
            <span>{toast}</span>
            <button
              type="button"
              onClick={clearToast}
              aria-label="Close message"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-white/15 dark:hover:bg-slate-900/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

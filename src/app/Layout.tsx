import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Bell, CalendarDays, Compass, Download, Home, LayoutDashboard, Monitor, Moon, Search, Sun, User, Users, WifiOff, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useApp } from './useApp';
import { AppLogo } from '../components/EntityLogo';
import { PullToRefresh } from '../components/PullToRefresh';
import { SearchSheet } from '../components/SearchSheet';
import { UpdateBanner } from '../components/UpdateBanner';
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

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const PWA_DISMISS_KEY = 'juet-connect-pwa-dismissed';

export function Layout() {
  const {
    isManager,
    unreadCount,
    themeMode,
    darkMode,
    cycleThemeMode,
    toast,
    toastAction,
    clearToast,
    notificationPromptOpen,
    dismissNotificationPrompt,
    refreshData,
    clubs,
    editions,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const navType = useNavigationType();
  const toastRef = useRef<HTMLDivElement | null>(null);
  const toastVisible = Boolean(toast && !notificationPromptOpen);
  const activeWorld = resolveActivePageWorld(location.pathname);
  const isHome = location.pathname === '/';
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolledDeep, setScrolledDeep] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [pwaDismissed, setPwaDismissed] = useState(() => {
    try {
      return localStorage.getItem(PWA_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  useToastMotion(toastRef, toastVisible);

  // Track scroll depth to show contextual club/fest title inside the sticky top bar
  useEffect(() => {
    const onScroll = () => setScrolledDeep(window.scrollY > 88);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [location.pathname]);

  // Capture web PWA install prompt
  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  const handleInstallPwa = () => {
    if (!deferredPrompt) return;
    void deferredPrompt.prompt().then(() => {
      setDeferredPrompt(null);
      setPwaDismissed(true);
    });
  };

  const dismissPwa = () => {
    setPwaDismissed(true);
    try {
      localStorage.setItem(PWA_DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  // Resolve contextual title when scrolled deep into a club or fest page
  const contextTitle = (() => {
    if (!scrolledDeep) return null;
    const clubMatch = location.pathname.match(/^\/clubs\/([^/]+)$/);
    if (clubMatch) {
      const club = clubs.find((c) => c.slug === clubMatch[1]);
      return club ? { title: club.name, sub: club.parentBody ?? 'Club / Wing' } : null;
    }
    const festMatch = location.pathname.match(/^\/fests\/([^/]+)\/(\d+)$/);
    if (festMatch) {
      const ed = editions.find((e) => e.festSlug === festMatch[1] && String(e.year) === festMatch[2]);
      return ed ? { title: `${ed.festName} ${ed.year}`, sub: ed.themeName } : null;
    }
    return null;
  })();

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

  // Listen for native Android back button fallback and push notification taps
  useEffect(() => {
    const onGoHome = () => navigate('/', { replace: true });
    const onNavigate = (event: Event) => {
      const target = (event as CustomEvent<string>).detail;
      if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
        navigate(target);
      }
    };
    window.addEventListener('juet-go-home', onGoHome);
    window.addEventListener('juet-navigate', onNavigate);
    return () => {
      window.removeEventListener('juet-go-home', onGoHome);
      window.removeEventListener('juet-navigate', onNavigate);
    };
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
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4">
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
                  {contextTitle ? contextTitle.title : 'JUET Connect'}
                </span>
                <span
                  className={`font-ui mt-0.5 block truncate text-[10px] font-medium uppercase tracking-wider ${
                    activeWorld ? '' : 'text-slate-500 dark:text-slate-400'
                  }`}
                  style={activeWorld ? { color: activeWorld.textMuted } : undefined}
                >
                  {contextTitle ? contextTitle.sub : 'Campus Hub'}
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

      {/* In-app Android APK update banner */}
      <UpdateBanner />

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

      {/* Web PWA Install banner (shown only when installable & not dismissed) */}
      {deferredPrompt && !pwaDismissed && !hideBottomBar ? (
        <div className="border-b border-[#1b4d3e]/20 bg-[#dfece5]/90 px-4 py-2 dark:border-[#52997c]/30 dark:bg-[#19332a]/90">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#143d30] dark:text-[#b4decb]">
              Install JUET Connect on your home screen for faster access.
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={handleInstallPwa}
                className="font-ui inline-flex min-h-8 items-center gap-1 rounded-full bg-[#1b4d3e] px-3 text-[11px] font-bold text-white hover:opacity-90"
              >
                <Download className="h-3 w-3" aria-hidden="true" />
                Install
              </button>
              <button
                type="button"
                onClick={dismissPwa}
                aria-label="Dismiss install banner"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#143d30] hover:bg-black/10 dark:text-[#b4decb]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main layout: single column on mobile, sidebar rail + fluid content on desktop (lg:) */}
      <PullToRefresh onRefresh={refreshData}>
        <div className="mx-auto flex w-full max-w-5xl gap-6 px-4 pb-8 pt-4 sm:pt-6">
          {!hideBottomBar ? (
            <aside
              aria-label="Desktop navigation"
              className="hidden w-52 shrink-0 lg:block"
            >
              <div className="sticky top-24 space-y-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        `font-ui flex min-h-11 items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition-all ${
                          activeWorld
                            ? 'hover:bg-white/10'
                            : isActive
                              ? `${item.pillClass} ${item.activeClass} shadow-xs`
                              : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                        }`
                      }
                      style={({ isActive }) =>
                        activeWorld
                          ? {
                              color: isActive ? activeWorld.accent : activeWorld.textMuted,
                              backgroundColor: isActive ? 'rgba(255,255,255,0.08)' : undefined,
                            }
                          : undefined
                      }
                    >
                      <Icon className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
                <Link
                  to="/archive"
                  className="font-ui mt-3 flex min-h-10 items-center gap-3 rounded-xl border border-slate-200/70 px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-100/80 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/60"
                >
                  <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Fest archive</span>
                </Link>
              </div>
            </aside>
          ) : null}
          <main className="min-w-0 flex-1">
            <Outlet />
          </main>
        </div>
      </PullToRefresh>

      {/* Footer (96px bottom clearance above mobile glass bottom navbar) */}
      <footer
        className={`mx-auto max-w-5xl border-t px-4 pt-6 type-caption ${
          hideBottomBar ? 'pb-8' : 'pb-24 lg:pb-10'
        } ${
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

      {/* Layered glass bottom navigation bar on mobile (hidden on lg: where sidebar rail renders) */}
      {!hideBottomBar ? (
        <nav
          aria-label="Main navigation"
          className={`safe-bottom fixed inset-x-0 bottom-0 z-30 border-t transition-colors duration-300 lg:hidden ${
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
                        className={`nav-pill-active inline-flex h-8 w-12 items-center justify-center rounded-full ${
                          isActive && !activeWorld ? `${item.pillClass} scale-105` : 'scale-95'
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
            {toastAction ? (
              <button
                type="button"
                onClick={() => {
                  const fn = toastAction.onClick;
                  clearToast();
                  fn();
                }}
                className="font-ui shrink-0 rounded-lg bg-[#f5d590] px-2.5 py-1 text-xs font-bold text-[#2c1c05] hover:opacity-90"
              >
                {toastAction.label}
              </button>
            ) : null}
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

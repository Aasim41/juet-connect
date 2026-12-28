import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  INITIAL_AUDIT_LOG,
  INITIAL_CLUBS,
  INITIAL_EDITIONS,
  INITIAL_EVENTS,
  INITIAL_FESTS,
  INITIAL_MEMBERSHIPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_POST_READS,
  INITIAL_POST_REPLIES,
  INITIAL_REGISTRATIONS,
  INITIAL_REPORTS,
  INITIAL_ROLE_REQUESTS,
  INITIAL_SETTINGS,
  INITIAL_TEAMS,
} from '../lib/mockData';
import { normalizeEnrolmentNo, normalizeUtr, suggestEnrolmentFromEmail } from '../lib/enrolment';
import type {
  AppNotification,
  AppSettings,
  AuditLogEntry,
  Club,
  ClubMembership,
  CustomQuestion,
  EditionStatus,
  EventItem,
  EventKind,
  Fest,
  FestEdition,
  FestTheme,
  Post,
  PostAudience,
  PostReadReceipt,
  PostReply,
  Profile,
  Registration,
  ReportItem,
  RequestedRole,
  RoleRequest,
  Team,
  UserRole,
} from '../lib/types';

export type ThemeMode = 'system' | 'light' | 'dark';

interface AppContextValue {
  role: UserRole;
  currentUser: Profile | null;
  themeMode: ThemeMode;
  darkMode: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  toast: string | null;
  showToast: (message: string) => void;
  clearToast: () => void;
  notificationPromptOpen: boolean;
  dismissNotificationPrompt: (enabled: boolean) => void;
  clubs: Club[];
  memberships: ClubMembership[];
  fests: Fest[];
  editions: FestEdition[];
  events: EventItem[];
  teams: Team[];
  registrations: Registration[];
  posts: Post[];
  replies: PostReply[];
  readReceipts: PostReadReceipt[];
  notifications: AppNotification[];
  reports: ReportItem[];
  auditLog: AuditLogEntry[];
  roleRequests: RoleRequest[];
  settings: AppSettings;
  isManager: boolean;
  managedClubIds: string[];
  managedEditionIds: string[];
  unreadCount: number;
  signInWithEmail: (email: string) => Profile;
  signOut: () => void;
  updateProfile: (updates: {
    fullName: string;
    enrolmentNo: string;
    branch: string;
    year: number;
    phone: string;
    onboarded?: boolean;
    requestedRole?: RequestedRole;
  }) => void;
  submitRoleRequest: (requestedRole: 'coordinator' | 'organiser', targetIds: string[]) => void;
  decideRoleRequest: (requestId: string, approve: boolean) => void;
  joinClub: (clubId: string) => void;
  leaveClub: (clubId: string) => void;
  toggleMuteClub: (clubId: string) => void;
  decideMember: (clubId: string, userId: string, approve: boolean) => void;
  assignCoordinator: (clubId: string, fullName: string, email?: string) => void;
  removeCoordinator: (clubId: string, userId: string) => void;
  registerForEvent: (params: {
    eventId: string;
    answers: Record<string, string | boolean>;
    teamName?: string;
    joinCode?: string;
  }) => { ok: true; registrationId: string } | { ok: false; error: string };
  cancelRegistration: (registrationId: string) => { ok: boolean; error?: string };
  submitUtr: (registrationId: string, rawUtr: string) => { ok: boolean; error?: string };
  reviewPayment: (registrationId: string, approve: boolean, reason: string) => void;
  createPost: (params: {
    clubId: string;
    title: string;
    body: string;
    audience: PostAudience;
    subClub?: string | null;
    imageUrl?: string | null;
    imageName?: string | null;
  }) => void;
  editPost: (
    postId: string,
    title: string,
    body: string,
    imageUrl?: string | null,
    imageName?: string | null,
  ) => void;
  deletePost: (postId: string) => void;
  addReply: (postId: string, body: string) => void;
  deleteReply: (replyId: string) => void;
  markPostRead: (postId: string) => void;
  createEvent: (params: {
    clubId: string | null;
    editionId: string | null;
    title: string;
    kind: EventKind;
    subClub?: string | null;
    bannerUrl?: string | null;
    bannerName?: string | null;
    venue: string;
    startsAt: string;
    endsAt: string;
    regClosesAt: string;
    capacity: number | null;
    feePaise: number;
    feeBasis: 'person' | 'team';
    upiId: string | null;
    upiPayeeName?: string | null;
    teamMin: number;
    teamMax: number;
    questions?: CustomQuestion[];
    notifyMembers: boolean;
    description: string;
  }) => void;
  cancelEvent: (eventId: string, reason: string) => void;
  updateEditionTheme: (editionId: string, themeName: string, tagline: string, theme: FestTheme) => void;
  updateEditionStatus: (editionId: string, status: EditionStatus) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  submitReport: (targetType: 'post' | 'event', targetId: string, targetTitle: string, reason: string) => void;
  resolveReport: (reportId: string) => void;
  createClub: (club: {
    name: string;
    parentBody?: string;
    category: string;
    summary: string;
    joinPolicy: 'open' | 'approval';
  }) => void;
  updateAllowedDomains: (domains: string[]) => void;
  deleteAccount: () => void;
  addAudit: (action: string, target: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_MODE_KEY = 'juet-connect-v2-theme-mode';
const USER_STORAGE_KEY = 'juet-connect-v2-user';
const MEMBERSHIPS_STORAGE_KEY = 'juet-connect-v2-memberships';
const REPLIES_STORAGE_KEY = 'juet-connect-v2-replies';
const READS_STORAGE_KEY = 'juet-connect-v2-reads';
const POSTS_STORAGE_KEY = 'juet-connect-v2-posts';
const EVENTS_STORAGE_KEY = 'juet-connect-v2-events';
const REGISTRATIONS_STORAGE_KEY = 'juet-connect-v2-registrations';
const TEAMS_STORAGE_KEY = 'juet-connect-v2-teams';
const NOTIFICATIONS_STORAGE_KEY = 'juet-connect-v2-notifications';
const REPORTS_STORAGE_KEY = 'juet-connect-v2-reports';
const AUDIT_STORAGE_KEY = 'juet-connect-v2-audit';
const CLUBS_STORAGE_KEY = 'juet-connect-v2-clubs';
const EDITIONS_STORAGE_KEY = 'juet-connect-v2-editions';
const ROLE_REQUESTS_STORAGE_KEY = 'juet-connect-v2-role-requests';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson(key: string, value: unknown): void {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota or private-mode failures
  }
}

function getSystemDark(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<Profile | null>(() =>
    loadJson<Profile | null>(USER_STORAGE_KEY, null),
  );
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(THEME_MODE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
      return 'system';
    } catch {
      return 'system';
    }
  });
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(getSystemDark);
  const [toast, setToast] = useState<string | null>(null);
  const [hasSeenNotifPrompt, setHasSeenNotifPrompt] = useState(false);
  const [notificationPromptOpen, setNotificationPromptOpen] = useState(false);

  const [clubs, setClubs] = useState<Club[]>(() => loadJson<Club[]>(CLUBS_STORAGE_KEY, INITIAL_CLUBS));
  const [memberships, setMemberships] = useState<ClubMembership[]>(() =>
    loadJson<ClubMembership[]>(MEMBERSHIPS_STORAGE_KEY, INITIAL_MEMBERSHIPS),
  );
  const [fests] = useState<Fest[]>(INITIAL_FESTS);
  const [editions, setEditions] = useState<FestEdition[]>(() =>
    loadJson<FestEdition[]>(EDITIONS_STORAGE_KEY, INITIAL_EDITIONS),
  );
  const [events, setEvents] = useState<EventItem[]>(() =>
    loadJson<EventItem[]>(EVENTS_STORAGE_KEY, INITIAL_EVENTS),
  );
  const [teams, setTeams] = useState<Team[]>(() => loadJson<Team[]>(TEAMS_STORAGE_KEY, INITIAL_TEAMS));
  const [registrations, setRegistrations] = useState<Registration[]>(() =>
    loadJson<Registration[]>(REGISTRATIONS_STORAGE_KEY, INITIAL_REGISTRATIONS),
  );
  const [posts, setPosts] = useState<Post[]>(() => loadJson<Post[]>(POSTS_STORAGE_KEY, INITIAL_POSTS));
  const [replies, setReplies] = useState<PostReply[]>(() =>
    loadJson<PostReply[]>(REPLIES_STORAGE_KEY, INITIAL_POST_REPLIES),
  );
  const [readReceipts, setReadReceipts] = useState<PostReadReceipt[]>(() =>
    loadJson<PostReadReceipt[]>(READS_STORAGE_KEY, INITIAL_POST_READS),
  );
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    loadJson<AppNotification[]>(NOTIFICATIONS_STORAGE_KEY, INITIAL_NOTIFICATIONS),
  );
  const [reports, setReports] = useState<ReportItem[]>(() =>
    loadJson<ReportItem[]>(REPORTS_STORAGE_KEY, INITIAL_REPORTS),
  );
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(() =>
    loadJson<AuditLogEntry[]>(AUDIT_STORAGE_KEY, INITIAL_AUDIT_LOG),
  );
  const [roleRequests, setRoleRequests] = useState<RoleRequest[]>(() =>
    loadJson<RoleRequest[]>(ROLE_REQUESTS_STORAGE_KEY, INITIAL_ROLE_REQUESTS),
  );
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);
  const [reportedKeys, setReportedKeys] = useState<Set<string>>(() => new Set());

  // Listen live to phone / OS theme changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const darkMode = themeMode === 'system' ? systemPrefersDark : themeMode === 'dark';

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(THEME_MODE_KEY, themeMode);
    } catch {
      // Ignore storage errors
    }
  }, [darkMode, themeMode]);

  useEffect(() => {
    saveJson(USER_STORAGE_KEY, currentUser);
  }, [currentUser]);

  useEffect(() => {
    saveJson(MEMBERSHIPS_STORAGE_KEY, memberships);
  }, [memberships]);

  useEffect(() => {
    saveJson(REPLIES_STORAGE_KEY, replies);
  }, [replies]);

  useEffect(() => {
    saveJson(READS_STORAGE_KEY, readReceipts);
  }, [readReceipts]);

  useEffect(() => {
    saveJson(CLUBS_STORAGE_KEY, clubs);
  }, [clubs]);

  useEffect(() => {
    saveJson(EDITIONS_STORAGE_KEY, editions);
  }, [editions]);

  useEffect(() => {
    saveJson(EVENTS_STORAGE_KEY, events);
  }, [events]);

  useEffect(() => {
    saveJson(POSTS_STORAGE_KEY, posts);
  }, [posts]);

  useEffect(() => {
    saveJson(REGISTRATIONS_STORAGE_KEY, registrations);
  }, [registrations]);

  useEffect(() => {
    saveJson(TEAMS_STORAGE_KEY, teams);
  }, [teams]);

  useEffect(() => {
    saveJson(NOTIFICATIONS_STORAGE_KEY, notifications);
  }, [notifications]);

  useEffect(() => {
    saveJson(REPORTS_STORAGE_KEY, reports);
  }, [reports]);

  useEffect(() => {
    saveJson(AUDIT_STORAGE_KEY, auditLog);
  }, [auditLog]);

  useEffect(() => {
    saveJson(ROLE_REQUESTS_STORAGE_KEY, roleRequests);
  }, [roleRequests]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
  }, []);

  const cycleThemeMode = useCallback(() => {
    setThemeModeState((prev) => (prev === 'system' ? 'light' : prev === 'light' ? 'dark' : 'system'));
  }, []);

  const managedClubIds = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.isAdmin) return clubs.map((club) => club.id);
    return memberships
      .filter((m) => m.userId === currentUser.id && m.role === 'coordinator' && m.status === 'approved')
      .map((m) => m.clubId);
  }, [clubs, currentUser, memberships]);

  const managedEditionIds = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.isAdmin) return editions.map((ed) => ed.id);
    return roleRequests
      .filter(
        (req) =>
          req.userId === currentUser.id &&
          req.requestedRole === 'organiser' &&
          req.status === 'approved',
      )
      .map((req) => req.targetId);
  }, [currentUser, editions, roleRequests]);

  const role: UserRole = useMemo(() => {
    if (!currentUser) return 'visitor';
    if (currentUser.isAdmin) return 'admin';
    if (managedClubIds.length > 0) return 'coordinator';
    if (managedEditionIds.length > 0) return 'organiser';
    return 'student';
  }, [currentUser, managedClubIds.length, managedEditionIds.length]);

  const isManager = managedClubIds.length > 0 || managedEditionIds.length > 0 || role === 'admin';

  const unreadCount = useMemo(
    () => (currentUser ? notifications.filter((item) => !item.readAt).length : 0),
    [currentUser, notifications],
  );

  const maybePromptNotifications = useCallback(() => {
    if (!hasSeenNotifPrompt) {
      setHasSeenNotifPrompt(true);
      setNotificationPromptOpen(true);
    }
  }, [hasSeenNotifPrompt]);

  const dismissNotificationPrompt = useCallback(
    (enabled: boolean) => {
      setNotificationPromptOpen(false);
      showToast(enabled ? 'Alerts turned on.' : 'No worries — your inbox still gets updates.');
    },
    [showToast],
  );

  const addAudit = useCallback(
    (action: string, target: string) => {
      setAuditLog((prev) => [
        {
          id: prev.length + 1,
          actorName: currentUser?.fullName ?? 'System',
          action,
          target,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
    },
    [currentUser],
  );

  const signInWithEmail = useCallback((rawEmail: string): Profile => {
    const email = rawEmail.trim().toLowerCase();
    const suggested = suggestEnrolmentFromEmail(email);
    const idSlug = (suggested || email.split('@')[0] || 'student').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const created: Profile = {
      id: `u-${idSlug}`,
      fullName: currentUser?.email === email ? currentUser.fullName : '',
      email,
      enrolmentNo: suggested || (currentUser?.email === email ? currentUser.enrolmentNo : null),
      branch: currentUser?.email === email ? currentUser.branch : 'CSE',
      year: currentUser?.email === email ? currentUser.year : 1,
      phone: currentUser?.email === email ? currentUser.phone : null,
      isAdmin: false,
      isSuspended: false,
      onboarded: false,
      requestedRole: 'member',
    };
    setCurrentUser(created);
    return created;
  }, [currentUser]);

  const signOut = useCallback(() => {
    setCurrentUser(null);
    showToast('Signed out.');
  }, [showToast]);

  const updateProfile = useCallback(
    (updates: {
      fullName: string;
      enrolmentNo: string;
      branch: string;
      year: number;
      phone: string;
      onboarded?: boolean;
      requestedRole?: RequestedRole;
    }) => {
      const cleanPhone = updates.phone.replace(/\D/g, '').slice(0, 10);
      setCurrentUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          fullName: updates.fullName.trim(),
          enrolmentNo: normalizeEnrolmentNo(updates.enrolmentNo),
          branch: updates.branch.trim() || null,
          year: updates.year,
          phone: cleanPhone || null,
          onboarded: updates.onboarded ?? true,
          requestedRole: updates.requestedRole ?? prev.requestedRole ?? 'member',
        };
      });
      showToast('Profile saved.');
    },
    [showToast],
  );

  const submitRoleRequest = useCallback(
    (requestedRole: 'coordinator' | 'organiser', targetIds: string[]) => {
      if (!currentUser || targetIds.length === 0) return;
      const now = new Date().toISOString();
      setRoleRequests((prev) => {
        const additions: RoleRequest[] = [];
        for (const targetId of targetIds) {
          const exists = prev.some(
            (r) =>
              r.userId === currentUser.id &&
              r.requestedRole === requestedRole &&
              r.targetId === targetId &&
              r.status === 'pending',
          );
          if (exists) continue;
          const targetName =
            requestedRole === 'coordinator'
              ? clubs.find((c) => c.id === targetId)?.name ?? 'Club'
              : (() => {
                  const ed = editions.find((e) => e.id === targetId);
                  return ed ? `${ed.festName} ${ed.year}` : 'Fest';
                })();
          additions.push({
            id: `rr-${Date.now()}-${targetId}`,
            userId: currentUser.id,
            userName: currentUser.fullName || currentUser.enrolmentNo || currentUser.email,
            email: currentUser.email,
            enrolmentNo: currentUser.enrolmentNo,
            requestedRole,
            targetId,
            targetName,
            status: 'pending',
            createdAt: now,
          });
        }
        return additions.length > 0 ? [...additions, ...prev] : prev;
      });
      showToast(
        requestedRole === 'coordinator'
          ? 'Coordinator request submitted for admin approval.'
          : 'Organiser request submitted for admin approval.',
      );
    },
    [clubs, currentUser, editions, showToast],
  );

  const decideRoleRequest = useCallback(
    (requestId: string, approve: boolean) => {
      const req = roleRequests.find((r) => r.id === requestId);
      if (!req) return;
      setRoleRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: approve ? 'approved' : 'declined' } : r)),
      );
      if (approve && req.requestedRole === 'coordinator') {
        setMemberships((prev) => {
          const existing = prev.find((m) => m.clubId === req.targetId && m.userId === req.userId);
          if (existing) {
            return prev.map((m) =>
              m.clubId === req.targetId && m.userId === req.userId
                ? { ...m, role: 'coordinator', status: 'approved' }
                : m,
            );
          }
          return [
            ...prev,
            {
              clubId: req.targetId,
              userId: req.userId,
              userName: req.userName,
              enrolmentNo: req.enrolmentNo,
              branch: null,
              year: null,
              role: 'coordinator',
              status: 'approved',
              muted: false,
              joinedAt: new Date().toISOString(),
            },
          ];
        });
      }
      addAudit(
        approve ? `approved_${req.requestedRole}` : `declined_${req.requestedRole}`,
        `${req.userName} → ${req.targetName}`,
      );
      showToast(approve ? `${req.userName} approved as ${req.requestedRole}.` : 'Request declined.');
    },
    [addAudit, roleRequests, showToast],
  );

  const joinClub = useCallback(
    (clubId: string) => {
      if (!currentUser) return;
      const club = clubs.find((item) => item.id === clubId);
      if (!club) return;
      const status = club.joinPolicy === 'open' ? 'approved' : 'pending';
      setMemberships((prev) => {
        const exists = prev.some((m) => m.clubId === clubId && m.userId === currentUser.id);
        if (exists) return prev;
        return [
          ...prev,
          {
            clubId,
            userId: currentUser.id,
            userName: currentUser.fullName,
            enrolmentNo: currentUser.enrolmentNo,
            branch: currentUser.branch,
            year: currentUser.year,
            role: 'member',
            status,
            muted: false,
            joinedAt: new Date().toISOString(),
          },
        ];
      });
      if (status === 'approved') {
        setClubs((prev) =>
          prev.map((item) => (item.id === clubId ? { ...item, memberCount: item.memberCount + 1 } : item)),
        );
        showToast(`You joined ${club.name}.`);
      } else {
        showToast(`Request sent to ${club.name}.`);
      }
      maybePromptNotifications();
    },
    [clubs, currentUser, maybePromptNotifications, showToast],
  );

  const leaveClub = useCallback(
    (clubId: string) => {
      if (!currentUser) return;
      const existing = memberships.find((m) => m.clubId === clubId && m.userId === currentUser.id);
      if (!existing) return;
      setMemberships((prev) => prev.filter((m) => !(m.clubId === clubId && m.userId === currentUser.id)));
      if (existing.status === 'approved') {
        setClubs((prev) =>
          prev.map((item) =>
            item.id === clubId ? { ...item, memberCount: Math.max(0, item.memberCount - 1) } : item,
          ),
        );
      }
      showToast('Left the club.');
    },
    [currentUser, memberships, showToast],
  );

  const toggleMuteClub = useCallback(
    (clubId: string) => {
      if (!currentUser) return;
      setMemberships((prev) =>
        prev.map((m) =>
          m.clubId === clubId && m.userId === currentUser.id ? { ...m, muted: !m.muted } : m,
        ),
      );
      showToast('Notification setting updated.');
    },
    [currentUser, showToast],
  );

  const decideMember = useCallback(
    (clubId: string, userId: string, approve: boolean) => {
      if (approve) {
        setMemberships((prev) =>
          prev.map((m) => (m.clubId === clubId && m.userId === userId ? { ...m, status: 'approved' } : m)),
        );
        setClubs((prev) =>
          prev.map((c) => (c.id === clubId ? { ...c, memberCount: c.memberCount + 1 } : c)),
        );
        showToast('Member approved.');
      } else {
        setMemberships((prev) => prev.filter((m) => !(m.clubId === clubId && m.userId === userId)));
        showToast('Request declined.');
      }
    },
    [showToast],
  );

  const assignCoordinator = useCallback(
    (clubId: string, fullName: string, email?: string) => {
      const cleanName = fullName.trim();
      if (!cleanName) return;
      const club = clubs.find((c) => c.id === clubId);
      if (!club) return;
      const cleanEmail = email?.trim().toLowerCase() ?? '';
      const enrolmentNo = cleanEmail.endsWith('@juetguna.in')
        ? normalizeEnrolmentNo(cleanEmail.split('@')[0] ?? '')
        : null;

      const existing = memberships.find(
        (m) => m.clubId === clubId && m.userName.toLowerCase() === cleanName.toLowerCase(),
      );
      if (existing) {
        const wasPending = existing.status !== 'approved';
        setMemberships((prev) =>
          prev.map((m) =>
            m.clubId === clubId && m.userId === existing.userId
              ? { ...m, role: 'coordinator', status: 'approved' }
              : m,
          ),
        );
        if (wasPending) {
          setClubs((prev) =>
            prev.map((c) => (c.id === clubId ? { ...c, memberCount: c.memberCount + 1 } : c)),
          );
        }
      } else {
        setMemberships((prev) => [
          ...prev,
          {
            clubId,
            userId: `u-coord-${Date.now()}`,
            userName: cleanName,
            enrolmentNo,
            branch: null,
            year: null,
            role: 'coordinator',
            status: 'approved',
            muted: false,
            joinedAt: new Date().toISOString(),
          },
        ]);
        setClubs((prev) =>
          prev.map((c) => (c.id === clubId ? { ...c, memberCount: c.memberCount + 1 } : c)),
        );
      }

      addAudit('assigned_coordinator', `${cleanName} → ${club.name}`);
      showToast(`${cleanName} assigned to ${club.name}.`);
    },
    [addAudit, clubs, memberships, showToast],
  );

  const removeCoordinator = useCallback(
    (clubId: string, userId: string) => {
      const club = clubs.find((c) => c.id === clubId);
      const member = memberships.find((m) => m.clubId === clubId && m.userId === userId);
      if (!club || !member) return;
      setMemberships((prev) =>
        prev.map((m) =>
          m.clubId === clubId && m.userId === userId ? { ...m, role: 'member' } : m,
        ),
      );
      addAudit('removed_coordinator', `${member.userName} ← ${club.name}`);
      showToast(`Removed ${member.userName} as coordinator of ${club.name}.`);
    },
    [addAudit, clubs, memberships, showToast],
  );

  const registerForEvent = useCallback(
    (params: {
      eventId: string;
      answers: Record<string, string | boolean>;
      teamName?: string;
      joinCode?: string;
    }): { ok: true; registrationId: string } | { ok: false; error: string } => {
      if (!currentUser) return { ok: false, error: 'Please complete onboarding first.' };
      const event = events.find((e) => e.id === params.eventId);
      if (!event) return { ok: false, error: 'Event not found.' };
      if (event.status !== 'published') return { ok: false, error: 'Registration is closed.' };
      if (event.capacity !== null && event.registeredCount >= event.capacity) {
        return { ok: false, error: 'All seats are full.' };
      }

      const existing = registrations.find(
        (r) => r.eventId === event.id && r.userId === currentUser.id && r.status !== 'cancelled',
      );
      if (existing) {
        return { ok: false, error: 'You are already registered.' };
      }

      let teamId: string | null = null;
      let status: Registration['status'] = event.feePaise > 0 ? 'awaiting_payment' : 'confirmed';

      if (event.teamMax > 1) {
        if (params.joinCode?.trim()) {
          const code = params.joinCode.trim().toLowerCase();
          const team = teams.find((t) => t.eventId === event.id && t.joinCode.toLowerCase() === code);
          if (!team) return { ok: false, error: 'Team join code not found for this event.' };
          if (team.members.length >= event.teamMax) return { ok: false, error: 'That team is already full.' };
          teamId = team.id;
          if (event.feeBasis === 'team' && team.paymentStatus === 'confirmed') {
            status = 'confirmed';
          } else if (event.feeBasis === 'team' && team.paymentStatus === 'under_review') {
            status = 'under_review';
          }
          setTeams((prev) =>
            prev.map((t) =>
              t.id === team.id
                ? {
                    ...t,
                    members: [
                      ...t.members,
                      {
                        userId: currentUser.id,
                        fullName: currentUser.fullName,
                        branch: currentUser.branch,
                        year: currentUser.year,
                        isLeader: false,
                      },
                    ],
                  }
                : t,
            ),
          );
        } else {
          const name = params.teamName?.trim();
          if (!name) return { ok: false, error: 'Enter a team name or join code.' };
          teamId = `team-${Date.now()}`;
          const newTeam: Team = {
            id: teamId,
            eventId: event.id,
            name,
            joinCode: Math.random().toString(16).slice(2, 10),
            leaderId: currentUser.id,
            paymentStatus: event.feePaise > 0 ? 'awaiting_payment' : null,
            utr: null,
            rejectReason: null,
            members: [
              {
                userId: currentUser.id,
                fullName: currentUser.fullName,
                branch: currentUser.branch,
                year: currentUser.year,
                isLeader: true,
              },
            ],
          };
          setTeams((prev) => [...prev, newTeam]);
        }
      }

      const regId = `reg-${Date.now()}`;
      const newReg: Registration = {
        id: regId,
        eventId: event.id,
        userId: currentUser.id,
        userName: currentUser.fullName,
        enrolmentNo: currentUser.enrolmentNo,
        branch: currentUser.branch,
        year: currentUser.year,
        email: currentUser.email,
        phone: currentUser.phone,
        teamId,
        answers: params.answers,
        status,
        utr: null,
        rejectReason: null,
        expiresAt:
          status === 'awaiting_payment'
            ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
            : null,
        createdAt: new Date().toISOString(),
      };

      setRegistrations((prev) => [newReg, ...prev]);
      setEvents((prev) =>
        prev.map((e) => (e.id === event.id ? { ...e, registeredCount: e.registeredCount + 1 } : e)),
      );
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: status === 'confirmed' ? 'Registration confirmed' : 'Seat held for 24 hours',
          body:
            status === 'confirmed'
              ? `You are registered for ${event.title}.`
              : `Pay via UPI and enter your UTR for ${event.title}.`,
          url: '/me/registrations',
          readAt: null,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast(status === 'confirmed' ? 'Registered!' : 'Seat held — complete UPI payment.');
      maybePromptNotifications();
      return { ok: true, registrationId: regId };
    },
    [currentUser, events, maybePromptNotifications, registrations, showToast, teams],
  );

  const cancelRegistration = useCallback(
    (registrationId: string): { ok: boolean; error?: string } => {
      const reg = registrations.find((r) => r.id === registrationId);
      if (!reg) return { ok: false, error: 'Registration not found.' };
      const event = events.find((e) => e.id === reg.eventId);
      if (reg.status === 'under_review') {
        return { ok: false, error: 'Payment is under review. Ask the organiser to cancel it.' };
      }
      if (reg.status === 'confirmed' && event && event.feePaise > 0) {
        return { ok: false, error: 'Paid registrations need the organiser to cancel.' };
      }
      setRegistrations((prev) =>
        prev.map((r) => (r.id === registrationId ? { ...r, status: 'cancelled', expiresAt: null } : r)),
      );
      setEvents((prev) =>
        prev.map((e) =>
          e.id === reg.eventId ? { ...e, registeredCount: Math.max(0, e.registeredCount - 1) } : e,
        ),
      );
      showToast('Registration cancelled.');
      return { ok: true };
    },
    [events, registrations, showToast],
  );

  const submitUtr = useCallback(
    (registrationId: string, rawUtr: string): { ok: boolean; error?: string } => {
      const utr = normalizeUtr(rawUtr);
      if (utr.length < 8) return { ok: false, error: 'Enter a valid transaction reference (UTR).' };
      const duplicate = registrations.some(
        (r) => r.id !== registrationId && r.utr === utr && r.status !== 'rejected',
      );
      if (duplicate) return { ok: false, error: 'This UTR is already used by another registration.' };

      const target = registrations.find((r) => r.id === registrationId);
      if (!target) return { ok: false, error: 'Registration not found.' };

      setRegistrations((prev) =>
        prev.map((r) => {
          const sameTeam = target.teamId && r.teamId === target.teamId;
          if (r.id === registrationId || sameTeam) {
            return { ...r, utr, status: 'under_review', rejectReason: null, expiresAt: null };
          }
          return r;
        }),
      );
      if (target.teamId) {
        setTeams((prev) =>
          prev.map((t) =>
            t.id === target.teamId
              ? { ...t, utr, paymentStatus: 'under_review', rejectReason: null }
              : t,
          ),
        );
      }
      showToast('UTR sent for review.');
      return { ok: true };
    },
    [registrations, showToast],
  );

  const reviewPayment = useCallback(
    (registrationId: string, approve: boolean, reason: string) => {
      const target = registrations.find((r) => r.id === registrationId);
      if (!target) return;
      const nextStatus: Registration['status'] = approve ? 'confirmed' : 'rejected';
      setRegistrations((prev) =>
        prev.map((r) => {
          const sameTeam = target.teamId && r.teamId === target.teamId;
          if (r.id === registrationId || sameTeam) {
            return {
              ...r,
              status: nextStatus,
              rejectReason: approve ? null : reason.trim() || 'Could not verify payment.',
              expiresAt: null,
            };
          }
          return r;
        }),
      );
      if (target.teamId) {
        setTeams((prev) =>
          prev.map((t) =>
            t.id === target.teamId
              ? {
                  ...t,
                  paymentStatus: nextStatus,
                  rejectReason: approve ? null : reason.trim() || 'Could not verify payment.',
                }
              : t,
          ),
        );
      }
      addAudit(approve ? 'approved_payment' : 'rejected_payment', `${target.userName} (${target.utr ?? 'no UTR'})`);
      showToast(approve ? 'Payment confirmed.' : 'Payment rejected.');
    },
    [addAudit, registrations, showToast],
  );

  // Notices are strictly scoped to clubs/wings only
  const createPost = useCallback(
    (params: {
      clubId: string;
      title: string;
      body: string;
      audience: PostAudience;
      subClub?: string | null;
      imageUrl?: string | null;
      imageName?: string | null;
    }) => {
      const club = clubs.find((c) => c.id === params.clubId);
      if (!club) return;
      const hasImage = Boolean(params.imageUrl);
      const newPost: Post = {
        id: `post-${Date.now()}`,
        clubId: club.id,
        editionId: null,
        hostName: club.name,
        hostSlug: club.slug,
        authorName: currentUser?.fullName ?? 'Coordinator',
        title: params.title.trim(),
        body: params.body.trim(),
        imageUrl: params.imageUrl ?? null,
        imageName: params.imageName ?? null,
        imageIsPrivate: params.audience === 'members' && hasImage,
        subClub: params.subClub || null,
        audience: params.audience,
        createdAt: new Date().toISOString(),
        updatedAt: null,
        deletedAt: null,
      };
      setPosts((prev) => [newPost, ...prev]);
      showToast(
        params.audience === 'members'
          ? 'Members-only notice sent to enrolled members.'
          : 'Public notice published.',
      );
    },
    [clubs, currentUser, showToast],
  );

  const editPost = useCallback(
    (
      postId: string,
      title: string,
      body: string,
      imageUrl?: string | null,
      imageName?: string | null,
    ) => {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? {
                ...p,
                title: title.trim(),
                body: body.trim(),
                imageUrl: imageUrl !== undefined ? imageUrl : p.imageUrl,
                imageName: imageName !== undefined ? imageName : p.imageName,
                imageIsPrivate: p.audience === 'members' && Boolean(imageUrl !== undefined ? imageUrl : p.imageUrl),
                updatedAt: new Date().toISOString(),
              }
            : p,
        ),
      );
      showToast('Notice updated.');
    },
    [showToast],
  );

  const deletePost = useCallback(
    (postId: string) => {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, deletedAt: new Date().toISOString() } : p)),
      );
      showToast('Notice deleted.');
    },
    [showToast],
  );

  const addReply = useCallback(
    (postId: string, rawBody: string) => {
      const body = rawBody.trim();
      if (!body || !currentUser) return;
      const newReply: PostReply = {
        id: `reply-${Date.now()}`,
        postId,
        authorId: currentUser.id,
        authorName: currentUser.fullName,
        authorRole: role === 'visitor' ? 'student' : role,
        body: body.slice(0, 800),
        createdAt: new Date().toISOString(),
      };
      setReplies((prev) => [...prev, newReply]);
      showToast('Reply posted.');
    },
    [currentUser, role, showToast],
  );

  const deleteReply = useCallback(
    (replyId: string) => {
      setReplies((prev) => prev.filter((r) => r.id !== replyId));
      showToast('Reply deleted.');
    },
    [showToast],
  );

  const markPostRead = useCallback(
    (postId: string) => {
      if (!currentUser) return;
      setReadReceipts((prev) => {
        if (prev.some((r) => r.postId === postId && r.userId === currentUser.id)) {
          return prev;
        }
        return [
          ...prev,
          {
            postId,
            userId: currentUser.id,
            userName: currentUser.fullName || currentUser.enrolmentNo || 'Student',
            readAt: new Date().toISOString(),
          },
        ];
      });
      showToast('Marked as read.');
    },
    [currentUser, showToast],
  );

  // Activities are always public
  const createEvent = useCallback(
    (params: {
      clubId: string | null;
      editionId: string | null;
      title: string;
      kind: EventKind;
      subClub?: string | null;
      bannerUrl?: string | null;
      bannerName?: string | null;
      venue: string;
      startsAt: string;
      endsAt: string;
      regClosesAt: string;
      capacity: number | null;
      feePaise: number;
      feeBasis: 'person' | 'team';
      upiId: string | null;
      upiPayeeName?: string | null;
      teamMin: number;
      teamMax: number;
      questions?: CustomQuestion[];
      notifyMembers: boolean;
      description: string;
    }) => {
      const club = params.clubId ? clubs.find((c) => c.id === params.clubId) : null;
      const edition = params.editionId ? editions.find((e) => e.id === params.editionId) : null;
      const newEvent: EventItem = {
        id: `evt-${Date.now()}`,
        clubId: params.clubId,
        editionId: params.editionId,
        hostName: club ? club.name : edition ? `${edition.festName} ${edition.year}` : 'Campus',
        hostSlug: club ? club.slug : edition ? `${edition.festSlug}/${edition.year}` : '',
        kind: params.kind,
        title: params.title.trim(),
        description: params.description.trim(),
        posterColor: club ? club.logoColor : edition ? edition.theme.primary : '#1b4d3e',
        posterIcon: params.kind === 'workshop' ? 'terminal' : params.kind === 'activity' ? 'award' : 'rocket',
        bannerUrl: params.bannerUrl ?? null,
        bannerName: params.bannerName ?? null,
        subClub: params.subClub || null,
        venue: params.venue.trim(),
        startsAt: params.startsAt,
        endsAt: params.endsAt,
        regOpensAt: new Date().toISOString(),
        regClosesAt: params.regClosesAt,
        capacity: params.capacity,
        registeredCount: 0,
        teamMin: params.teamMin,
        teamMax: params.teamMax,
        feePaise: params.feePaise,
        feeBasis: params.feeBasis,
        upiId: params.upiId,
        upiPayeeName: params.upiPayeeName?.trim() || (club ? club.name : edition ? `${edition.festName} ${edition.year}` : null),
        questions: params.questions ?? [],
        membersOnly: false,
        status: 'published',
        cancelReason: null,
      };
      setEvents((prev) => [newEvent, ...prev]);
      if (params.notifyMembers) {
        setNotifications((prev) => [
          {
            id: `notif-${Date.now()}`,
            title: `${newEvent.hostName}${newEvent.subClub ? ` · ${newEvent.subClub}` : ''}: ${newEvent.title}`,
            body: `New ${params.kind} at ${params.venue.trim()}.`,
            url: `/events/${newEvent.id}`,
            readAt: null,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }
      showToast(params.notifyMembers ? 'Activity published and notified.' : 'Activity published.');
    },
    [clubs, editions, showToast],
  );

  const cancelEvent = useCallback(
    (eventId: string, reason: string) => {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? { ...e, status: 'cancelled', cancelReason: reason.trim() || 'Cancelled by organiser.' }
            : e,
        ),
      );
      showToast('Event cancelled. Registrants notified.');
    },
    [showToast],
  );

  const updateEditionTheme = useCallback(
    (editionId: string, themeName: string, tagline: string, theme: FestTheme) => {
      setEditions((prev) =>
        prev.map((ed) => (ed.id === editionId ? { ...ed, themeName, tagline, theme } : ed)),
      );
      addAudit('updated_theme', `${editionId} → ${theme.primary}/${theme.accent}`);
      showToast('Fest theme saved.');
    },
    [addAudit, showToast],
  );

  const updateEditionStatus = useCallback(
    (editionId: string, status: EditionStatus) => {
      setEditions((prev) => prev.map((ed) => (ed.id === editionId ? { ...ed, status } : ed)));
      addAudit('updated_edition_status', `${editionId} → ${status}`);
      showToast(`Edition set to ${status}.`);
    },
    [addAudit, showToast],
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, readAt: new Date().toISOString() } : item)),
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((item) => ({ ...item, readAt: item.readAt ?? now })));
    showToast('All caught up.');
  }, [showToast]);

  const submitReport = useCallback(
    (targetType: 'post' | 'event', targetId: string, targetTitle: string, reason: string) => {
      const key = `${targetType}:${targetId}`;
      if (reportedKeys.has(key)) {
        showToast('You already reported this item.');
        return;
      }
      setReportedKeys((prev) => new Set(prev).add(key));
      setReports((prev) => [
        {
          id: `rep-${Date.now()}`,
          targetType,
          targetId,
          targetTitle,
          reporterName: currentUser?.fullName ?? 'Student',
          reason: reason.trim() || 'Flagged for review',
          resolved: false,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      showToast('Report sent to admin.');
    },
    [currentUser, reportedKeys, showToast],
  );

  const resolveReport = useCallback(
    (reportId: string) => {
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, resolved: true } : r)));
      addAudit('resolved_report', reportId);
      showToast('Report marked resolved.');
    },
    [addAudit, showToast],
  );

  const createClub = useCallback(
    (input: {
      name: string;
      parentBody?: string;
      category: string;
      summary: string;
      joinPolicy: 'open' | 'approval';
    }) => {
      const slug = input.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const words = input.name.trim().split(/\s+/);
      const logoText = words.map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || 'CL';
      setClubs((prev) => [
        ...prev,
        {
          id: `club-${Date.now()}`,
          slug: slug || `club-${Date.now()}`,
          name: input.name.trim(),
          parentBody: input.parentBody?.trim() || null,
          category: input.category,
          summary: input.summary.trim(),
          about: input.summary.trim(),
          logoText,
          logoColor: '#1b4d3e',
          joinPolicy: input.joinPolicy,
          isActive: true,
          memberCount: 1,
        },
      ]);
      addAudit('created_club', input.name.trim());
      showToast(`Created ${input.name.trim()}.`);
    },
    [addAudit, showToast],
  );

  const updateAllowedDomains = useCallback(
    (domains: string[]) => {
      setSettings({ allowedEmailDomains: domains });
      addAudit('updated_domains', domains.length > 0 ? domains.join(', ') : 'open to all');
      showToast('Sign-in domain rules saved.');
    },
    [addAudit, showToast],
  );

  const deleteAccount = useCallback(() => {
    const uid = currentUser?.id;
    if (uid) {
      setMemberships((prev) => prev.filter((m) => m.userId !== uid));
      setReplies((prev) => prev.filter((r) => r.authorId !== uid));
      setReadReceipts((prev) => prev.filter((r) => r.userId !== uid));
      setRegistrations((prev) => prev.filter((r) => r.userId !== uid));
      setRoleRequests((prev) => prev.filter((r) => r.userId !== uid));
    }
    setCurrentUser(null);
    saveJson(USER_STORAGE_KEY, null);
    showToast('Account deleted. All personal data removed.');
  }, [currentUser?.id, showToast]);

  const value: AppContextValue = {
    role,
    currentUser,
    themeMode,
    darkMode,
    setThemeMode,
    cycleThemeMode,
    toast,
    showToast,
    clearToast,
    notificationPromptOpen,
    dismissNotificationPrompt,
    clubs,
    memberships,
    fests,
    editions,
    events,
    teams,
    registrations,
    posts,
    replies,
    readReceipts,
    notifications,
    reports,
    auditLog,
    roleRequests,
    settings,
    isManager,
    managedClubIds,
    managedEditionIds,
    unreadCount,
    signInWithEmail,
    signOut,
    updateProfile,
    submitRoleRequest,
    decideRoleRequest,
    joinClub,
    leaveClub,
    toggleMuteClub,
    decideMember,
    assignCoordinator,
    removeCoordinator,
    registerForEvent,
    cancelRegistration,
    submitUtr,
    reviewPayment,
    createPost,
    editPost,
    deletePost,
    addReply,
    deleteReply,
    markPostRead,
    createEvent,
    cancelEvent,
    updateEditionTheme,
    updateEditionStatus,
    markNotificationRead,
    markAllNotificationsRead,
    submitReport,
    resolveReport,
    createClub,
    updateAllowedDomains,
    deleteAccount,
    addAudit,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

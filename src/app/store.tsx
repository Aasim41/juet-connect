import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AppContext } from './useApp';
import type { AppContextValue, ThemeMode, ToastAction } from './useApp';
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
} from '../lib/campusData';
import { normalizeEnrolmentNo, normalizeUtr, suggestEnrolmentFromEmail } from '../lib/enrolment';
import {
  mapDbAudit,
  mapDbClub,
  mapDbClubMember,
  mapDbEdition,
  mapDbEvent,
  mapDbFest,
  mapDbNotification,
  mapDbPost,
  mapDbProfile,
  mapDbReadReceipt,
  mapDbRegistration,
  mapDbReply,
  mapDbReport,
  mapDbRoleRequest,
} from '../lib/mappers';
import type {
  DbAuditRow,
  DbClub,
  DbClubMemberRow,
  DbEvent,
  DbFest,
  DbFestEdition,
  DbNotificationRow,
  DbPollVote,
  DbPostRead,
  DbProfile,
  DbRegistrationRow,
  DbReportRow,
  DbRoleRequestRow,
  DbVisiblePost,
  DbVisibleReply,
} from '../lib/mappers';
import { dataUrlToBlob } from '../lib/image';
import { supabase } from '../lib/supabase';
import type {
  AppNotification,
  AppSettings,
  AuditLogEntry,
  BookmarkItem,
  Club,
  ClubAlertLevel,
  ClubMembership,
  CustomQuestion,
  EditionStatus,
  EventFeedbackItem,
  EventItem,
  EventKind,
  Fest,
  FestEdition,
  FestTheme,
  Post,
  PostAttachment,
  PostAudience,
  PostPoll,
  PostReadReceipt,
  PostReply,
  Profile,
  QuietHours,
  Registration,
  ReportItem,
  RequestedRole,
  RoleRequest,
  Team,
  UserRole,
} from '../lib/types';

import { backendApi } from '../lib/api';
import { triggerHaptic } from '../lib/haptics';
import {
  flushCachedPushToken,
  registerNativePush,
  requestNotificationPermission,
  showLocalNotification,
} from '../lib/push';

import {
  AUDIT_STORAGE_KEY,
  BOOKMARKS_STORAGE_KEY,
  CLUBS_STORAGE_KEY,
  DEFAULT_QUIET_HOURS,
  EDITIONS_STORAGE_KEY,
  EVENTS_STORAGE_KEY,
  EVENT_FEEDBACK_STORAGE_KEY,
  getSystemDark,
  isWithinQuietHours,
  loadJson,
  MEMBERSHIPS_STORAGE_KEY,
  NOTIFICATIONS_STORAGE_KEY,
  POSTS_STORAGE_KEY,
  QUIET_HOURS_STORAGE_KEY,
  READS_STORAGE_KEY,
  REGISTRATIONS_STORAGE_KEY,
  REPLIES_STORAGE_KEY,
  REPORTS_STORAGE_KEY,
  ROLE_REQUESTS_STORAGE_KEY,
  saveJson,
  TEAMS_STORAGE_KEY,
  THEME_MODE_KEY,
  USER_STORAGE_KEY,
} from './store/storage';
import { mergeEditionsWithBaseline, mergeEventsWithBaseline } from './store/merge';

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
  const [toastAction, setToastAction] = useState<ToastAction | null>(null);
  const [isHydrating, setIsHydrating] = useState<boolean>(() => backendApi.isReady);
  const [hasSeenNotifPrompt, setHasSeenNotifPrompt] = useState(false);
  const [notificationPromptOpen, setNotificationPromptOpen] = useState(false);

  const [clubs, setClubs] = useState<Club[]>(() => loadJson<Club[]>(CLUBS_STORAGE_KEY, INITIAL_CLUBS));
  const [memberships, setMemberships] = useState<ClubMembership[]>(() =>
    loadJson<ClubMembership[]>(MEMBERSHIPS_STORAGE_KEY, INITIAL_MEMBERSHIPS),
  );
  const [fests, setFests] = useState<Fest[]>(INITIAL_FESTS);
  const [editions, setEditions] = useState<FestEdition[]>(() =>
    loadJson<FestEdition[]>(EDITIONS_STORAGE_KEY, INITIAL_EDITIONS),
  );
  const [events, setEvents] = useState<EventItem[]>(() => {
    const saved = loadJson<EventItem[]>(EVENTS_STORAGE_KEY, INITIAL_EVENTS);
    const savedIds = new Set(saved.map((e) => e.id));
    const missing = INITIAL_EVENTS.filter((e) => !savedIds.has(e.id));
    return missing.length > 0 ? [...saved, ...missing] : saved;
  });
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
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    loadJson<BookmarkItem[]>(BOOKMARKS_STORAGE_KEY, []),
  );
  const [eventFeedback, setEventFeedback] = useState<EventFeedbackItem[]>(() =>
    loadJson<EventFeedbackItem[]>(EVENT_FEEDBACK_STORAGE_KEY, []),
  );
  const [quietHours, setQuietHours] = useState<QuietHours>(() =>
    loadJson<QuietHours>(QUIET_HOURS_STORAGE_KEY, DEFAULT_QUIET_HOURS),
  );
  const isQuietNow = useMemo(() => isWithinQuietHours(quietHours), [quietHours]);
  const quietHoursRef = useRef<QuietHours>(quietHours);
  useEffect(() => {
    quietHoursRef.current = quietHours;
  }, [quietHours]);
  const [reportedKeys, setReportedKeys] = useState<Set<string>>(() => new Set());
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [organiserEditionIds, setOrganiserEditionIds] = useState<string[]>([]);
  const syncingRef = useRef(false);

  const hydrateFromSupabase = useCallback(
    async (authUserId: string | null, showFeedback = false) => {
      if (!backendApi.isReady || !supabase || syncingRef.current) return;
      syncingRef.current = true;
      try {
        const [
          clubsRes,
          festsEdRes,
          eventsRes,
          countsRes,
          postsRes,
          repliesRes,
          votesRes,
        ] = await Promise.all([
          backendApi.fetchClubs(),
          backendApi.fetchFestsAndEditions(),
          backendApi.fetchPublishedEvents(),
          backendApi.fetchEventRegistrationCounts(),
          backendApi.fetchVisiblePosts(),
          backendApi.fetchVisibleReplies(),
          authUserId ? backendApi.fetchPollVotes() : Promise.resolve({ data: [] as DbPollVote[], error: null }),
        ]);

        const mappedClubs: Club[] =
          clubsRes.data && clubsRes.data.length > 0
            ? (clubsRes.data as DbClub[]).map(mapDbClub)
            : [];
        if (mappedClubs.length > 0) {
          setClubs(mappedClubs);
        }
        const clubById = new Map((mappedClubs.length > 0 ? mappedClubs : clubs).map((c) => [c.id, c]));

        const mappedFests: Fest[] =
          festsEdRes.fests.data && festsEdRes.fests.data.length > 0
            ? (festsEdRes.fests.data as DbFest[]).map(mapDbFest)
            : [];
        if (mappedFests.length > 0) {
          setFests(mappedFests);
        }
        const festById = new Map((mappedFests.length > 0 ? mappedFests : fests).map((f) => [f.id, f]));

        const mappedEditions: FestEdition[] =
          festsEdRes.editions.data && festsEdRes.editions.data.length > 0
            ? (festsEdRes.editions.data as DbFestEdition[]).map((row) => mapDbEdition(row, festById))
            : [];
        const mergedEditions = mergeEditionsWithBaseline(mappedEditions);
        setEditions(mergedEditions);
        const editionById = new Map(mergedEditions.map((e) => [e.id, e]));

        const countByEventId = new Map<string, number>();
        if (countsRes.data) {
          for (const row of countsRes.data as Array<{ event_id: string; registered_count: number }>) {
            countByEventId.set(row.event_id, Number(row.registered_count));
          }
        }
        if (!eventsRes.error && eventsRes.data) {
          const liveEvents = (eventsRes.data as DbEvent[]).map((row) =>
            mapDbEvent(row, clubById, editionById, countByEventId),
          );
          setEvents(mergeEventsWithBaseline(liveEvents));
        }

        const votesByPostId = new Map<string, Record<string, number>>();
        if (votesRes.data) {
          for (const v of votesRes.data as DbPollVote[]) {
            const existing = votesByPostId.get(v.post_id) ?? {};
            existing[v.user_id] = v.option_index;
            votesByPostId.set(v.post_id, existing);
          }
        }

        if (!postsRes.error && postsRes.data) {
          const postRows = postsRes.data as DbVisiblePost[];
          const mappedPosts = await Promise.all(
            postRows.map(async (row) => {
              let imageUrl: string | null = null;
              if (row.image_path) {
                const bucket = row.audience === 'members' ? 'private-media' : 'media';
                imageUrl = await backendApi.getImageUrl(bucket, row.image_path).catch(() => null);
              }
              return mapDbPost(row, votesByPostId, imageUrl);
            }),
          );
          setPosts(mappedPosts);

          if (authUserId && postRows.length > 0) {
            const receiptLists = await Promise.all(
              postRows.slice(0, 30).map((p) => backendApi.fetchPostReads(p.id)),
            );
            const allReceipts: PostReadReceipt[] = [];
            for (const res of receiptLists) {
              if (!res.error && res.data) {
                for (const r of res.data as DbPostRead[]) {
                  allReceipts.push(mapDbReadReceipt(r));
                }
              }
            }
            setReadReceipts(allReceipts);
          }
        }

        if (!repliesRes.error && repliesRes.data) {
          setReplies((repliesRes.data as DbVisibleReply[]).map(mapDbReply));
        }

        if (authUserId) {
          const [profRes, myMemRes, myRegRes, notifRes, orgRes, reqRes] = await Promise.all([
            backendApi.fetchMyProfile(authUserId),
            backendApi.fetchMyMemberships(authUserId),
            backendApi.fetchMyRegistrations(authUserId),
            backendApi.fetchMyNotifications(),
            backendApi.fetchMyFestOrganiserEditions(authUserId),
            backendApi.fetchMyRoleRequests(),
          ]);

          const profile = profRes.data ? mapDbProfile(profRes.data as DbProfile) : null;
          if (profile) {
            setCurrentUser(profile);
          }

          const myMemberships: ClubMembership[] = (
            (myMemRes.data ?? []) as DbClubMemberRow[]
          ).map((r) => mapDbClubMember(r, profile));

          const managedClubs = profile?.isAdmin
            ? Array.from(clubById.keys())
            : myMemberships
                .filter((m) => m.role === 'coordinator' && m.status === 'approved')
                .map((m) => m.clubId);

          if (managedClubs.length > 0) {
            const rosterResults = await Promise.all(
              managedClubs.map((cid) => backendApi.fetchClubMembers(cid)),
            );
            const merged = new Map<string, ClubMembership>();
            for (const m of myMemberships) merged.set(`${m.clubId}:${m.userId}`, m);
            for (const res of rosterResults) {
              if (!res.error && res.data) {
                for (const row of res.data as DbClubMemberRow[]) {
                  merged.set(`${row.club_id}:${row.user_id}`, mapDbClubMember(row, profile));
                }
              }
            }
            setMemberships(Array.from(merged.values()));
          } else {
            setMemberships(myMemberships);
          }

          if (!myRegRes.error && myRegRes.data) {
            setRegistrations(
              (myRegRes.data as DbRegistrationRow[]).map((r) => mapDbRegistration(r, profile)),
            );
          }
          if (!notifRes.error && notifRes.data) {
            setNotifications((notifRes.data as DbNotificationRow[]).map(mapDbNotification));
          }
          if (!orgRes.error && orgRes.data) {
            setOrganiserEditionIds(
              (orgRes.data as Array<{ edition_id: string }>).map((o) => o.edition_id),
            );
          }

          if (profile?.isAdmin) {
            const [adminReqRes, reportsRes, auditRes, settingsRes] = await Promise.all([
              backendApi.fetchRoleRequestsAdmin(),
              backendApi.fetchReportsAdmin(),
              backendApi.fetchAuditLogAdmin(),
              backendApi.fetchSettings(),
            ]);
            if (!adminReqRes.error && adminReqRes.data) {
              setRoleRequests(
                (adminReqRes.data as DbRoleRequestRow[]).map((r) =>
                  mapDbRoleRequest(r, clubById, editionById, profile),
                ),
              );
            }
            if (!reportsRes.error && reportsRes.data) {
              setReports((reportsRes.data as DbReportRow[]).map(mapDbReport));
            }
            if (!auditRes.error && auditRes.data) {
              setAuditLog((auditRes.data as DbAuditRow[]).map(mapDbAudit));
            }
            if (settingsRes.data) {
              const s = settingsRes.data as { allowed_email_domains?: string[] };
              setSettings({ allowedEmailDomains: s.allowed_email_domains ?? [] });
            }
          } else if (!reqRes.error && reqRes.data) {
            setRoleRequests(
              (reqRes.data as DbRoleRequestRow[]).map((r) =>
                mapDbRoleRequest(r, clubById, editionById, profile),
              ),
            );
          }
        }

        if (showFeedback) {
          setToast('Synced with campus server.');
        }
      } catch {
        if (showFeedback) {
          setToast('Offline — showing saved data.');
        }
      } finally {
        syncingRef.current = false;
        setIsHydrating(false);
      }
    },
    [clubs, fests],
  );

  // Attach Supabase Auth session listener, native deep-link OAuth handler & hydrate on mount
  useEffect(() => {
    if (!backendApi.isReady || !supabase) return;
    const client = supabase;
    let active = true;

    const handleOAuthCallbackUrl = async (rawUrl: string) => {
      if (!rawUrl || !rawUrl.startsWith('in.juetconnect.app://')) return;
      try {
        const queryPart = rawUrl.split('?')[1]?.split('#')[0] ?? '';
        const hashPart = rawUrl.split('#')[1] ?? '';
        const queryParams = new URLSearchParams(queryPart);
        const hashParams = new URLSearchParams(hashPart);
        const code = queryParams.get('code');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token');

        if (code) {
          const { error } = await client.auth.exchangeCodeForSession(code);
          if (error && active) setToast(`Sign-in failed: ${error.message}`);
        } else if (accessToken && refreshToken) {
          const { error } = await client.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error && active) setToast(`Sign-in failed: ${error.message}`);
        }
      } catch {
        if (active) setToast('Could not complete Google sign-in.');
      }
    };

    const onOAuthEvent = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === 'string') {
        void handleOAuthCallbackUrl(detail);
      }
    };
    window.addEventListener('juet-oauth-callback', onOAuthEvent);

    // Handle cold-start deep link saved by MainActivity before React mounted
    const win = window as unknown as {
      __pendingJuetOAuthUrl?: string;
      JuetNative?: { consumePendingOAuthUrl?: () => string };
    };
    const pendingFromNative = win.JuetNative?.consumePendingOAuthUrl?.() || win.__pendingJuetOAuthUrl || '';
    if (pendingFromNative) {
      win.__pendingJuetOAuthUrl = undefined;
      void handleOAuthCallbackUrl(pendingFromNative);
    }

    void client.auth.getSession().then(({ data }) => {
      if (!active) return;
      const uid = data.session?.user.id ?? null;
      setSupabaseUserId(uid);
      void hydrateFromSupabase(uid, false);
    });

    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const uid = session?.user.id ?? null;
      setSupabaseUserId(uid);
      void hydrateFromSupabase(uid, false);
    });

    return () => {
      active = false;
      window.removeEventListener('juet-oauth-callback', onOAuthEvent);
      sub.subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Realtime updates for notices, replies, read receipts & polls
  useEffect(() => {
    if (!backendApi.isReady || !supabase) return;
    const channel = supabase
      .channel('juet-connect-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => {
        void hydrateFromSupabase(supabaseUserId, false);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_replies' }, () => {
        void hydrateFromSupabase(supabaseUserId, false);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_reads' }, () => {
        void hydrateFromSupabase(supabaseUserId, false);
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_poll_votes' }, () => {
        void hydrateFromSupabase(supabaseUserId, false);
      });

    if (supabaseUserId) {
      channel.on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${supabaseUserId}`,
        },
        (payload) => {
          const row = payload.new as DbNotificationRow | undefined;
          if (!row?.id) return;
          const mapped = mapDbNotification(row);
          setNotifications((prev) =>
            prev.some((n) => n.id === mapped.id) ? prev : [mapped, ...prev],
          );
          if (!isWithinQuietHours(quietHoursRef.current)) {
            void showLocalNotification({
              title: mapped.title,
              body: mapped.body,
              url: mapped.url,
            });
          }
        },
      );
    }

    channel.subscribe();

    return () => {
      void supabase?.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseUserId]);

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
    const timer = window.setTimeout(() => {
      setToast(null);
      setToastAction(null);
    }, toastAction ? 5200 : 3200);
    return () => window.clearTimeout(timer);
  }, [toast, toastAction]);

  const showToast = useCallback((message: string, action?: ToastAction) => {
    setToast(message);
    setToastAction(action ?? null);
  }, []);

  const clearToast = useCallback(() => {
    setToast(null);
    setToastAction(null);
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
    if (supabaseUserId) return organiserEditionIds;
    return roleRequests
      .filter(
        (req) =>
          req.userId === currentUser.id &&
          req.requestedRole === 'organiser' &&
          req.status === 'approved',
      )
      .map((req) => req.targetId);
  }, [currentUser, editions, organiserEditionIds, roleRequests, supabaseUserId]);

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

  // Register native Android FCM push once signed in (prompt once on Android 13+)
  useEffect(() => {
    if (!supabaseUserId) return;
    void flushCachedPushToken();
    void registerNativePush({
      promptIfNeeded: true,
      onForeground: (title, body, url) => {
        setToast(body ? `${title}: ${body}` : title);
        if (url) {
          setToastAction({
            label: 'Open',
            onClick: () => window.dispatchEvent(new CustomEvent('juet-navigate', { detail: url })),
          });
        }
      },
      onTap: (url) => {
        window.dispatchEvent(new CustomEvent('juet-navigate', { detail: url }));
      },
      onError: (msg) => {
        setToast(`Push setup: ${msg}`);
      },
    });
  }, [supabaseUserId]);

  const dismissNotificationPrompt = useCallback(
    (enabled: boolean) => {
      setNotificationPromptOpen(false);
      if (enabled) {
        void requestNotificationPermission().then((perm) => {
          if (perm === 'granted') {
            void registerNativePush({
              promptIfNeeded: false,
              onForeground: (title, body, url) => {
                setToast(body ? `${title}: ${body}` : title);
                if (url) {
                  setToastAction({
                    label: 'Open',
                    onClick: () =>
                      window.dispatchEvent(new CustomEvent('juet-navigate', { detail: url })),
                  });
                }
              },
              onTap: (url) => {
                window.dispatchEvent(new CustomEvent('juet-navigate', { detail: url }));
              },
            });
          }
          showToast(
            perm === 'granted'
              ? 'Push alerts enabled.'
              : 'Alerts saved — updates appear in your inbox.',
          );
        });
      } else {
        showToast('No worries — your inbox still gets updates.');
      }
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
    if (backendApi.isReady && supabaseUserId) {
      void backendApi.signOut();
    }
    setSupabaseUserId(null);
    setOrganiserEditionIds([]);
    setCurrentUser(null);
    showToast('Signed out.');
  }, [showToast, supabaseUserId]);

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
      const nextEnrolment = normalizeEnrolmentNo(updates.enrolmentNo);
      const nextBranch = updates.branch.trim() || null;
      const nextOnboarded = updates.onboarded ?? true;
      setCurrentUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          fullName: updates.fullName.trim(),
          enrolmentNo: nextEnrolment,
          branch: nextBranch,
          year: updates.year,
          phone: cleanPhone || null,
          onboarded: nextOnboarded,
          requestedRole: updates.requestedRole ?? prev.requestedRole ?? 'member',
        };
      });
      if (backendApi.isReady && supabaseUserId) {
        void backendApi
          .updateProfile(supabaseUserId, {
            full_name: updates.fullName.trim(),
            enrolment_no: nextEnrolment,
            branch: nextBranch,
            year: updates.year,
            phone: cleanPhone || null,
            onboarded: nextOnboarded,
          })
          .then(({ error }) => {
            if (error) showToast(`Save failed: ${error.message}`);
          });
      }
      showToast('Profile saved.');
    },
    [showToast, supabaseUserId],
  );

  const submitRoleRequest = useCallback(
    (requestedRole: 'coordinator' | 'organiser', targetIds: string[]) => {
      if (!currentUser || targetIds.length === 0) return;
      if (backendApi.isReady && supabaseUserId) {
        void Promise.all(
          targetIds.map((targetId) =>
            backendApi.submitRoleRequest({
              requestedRole,
              clubId: requestedRole === 'coordinator' ? targetId : null,
              editionId: requestedRole === 'organiser' ? targetId : null,
            }),
          ),
        ).then(() => {
          void hydrateFromSupabase(supabaseUserId, false);
        });
      }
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
    [clubs, currentUser, editions, hydrateFromSupabase, showToast, supabaseUserId],
  );

  const decideRoleRequest = useCallback(
    (requestId: string, approve: boolean) => {
      const req = roleRequests.find((r) => r.id === requestId);
      if (!req) return;
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.decideRoleRequest(requestId, approve).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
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
    [addAudit, hydrateFromSupabase, roleRequests, showToast, supabaseUserId],
  );

  const joinClub = useCallback(
    (clubId: string) => {
      if (!currentUser) return;
      const club = clubs.find((item) => item.id === clubId);
      if (!club) return;
      const status = club.joinPolicy === 'open' ? 'approved' : 'pending';
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.joinClub(clubId).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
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
    [clubs, currentUser, hydrateFromSupabase, maybePromptNotifications, showToast, supabaseUserId],
  );

  const leaveClub = useCallback(
    (clubId: string) => {
      if (!currentUser) return;
      const existing = memberships.find((m) => m.clubId === clubId && m.userId === currentUser.id);
      if (!existing) return;
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.leaveClub(clubId).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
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
    [currentUser, hydrateFromSupabase, memberships, showToast, supabaseUserId],
  );

  const toggleMuteClub = useCallback(
    (clubId: string) => {
      if (!currentUser) return;
      const existing = memberships.find((m) => m.clubId === clubId && m.userId === currentUser.id);
      const nextMuted = existing ? !existing.muted : true;
      const nextLevel: ClubAlertLevel = nextMuted ? 'muted' : 'all';
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.setClubAlertLevel(clubId, supabaseUserId, nextLevel);
      }
      setMemberships((prev) =>
        prev.map((m) =>
          m.clubId === clubId && m.userId === currentUser.id
            ? { ...m, muted: nextMuted, alertLevel: nextLevel }
            : m,
        ),
      );
      showToast('Notification setting updated.');
    },
    [currentUser, memberships, showToast, supabaseUserId],
  );

  const setClubAlertLevel = useCallback(
    (clubId: string, level: ClubAlertLevel) => {
      if (!currentUser) return;
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.setClubAlertLevel(clubId, supabaseUserId, level);
      }
      setMemberships((prev) =>
        prev.map((m) =>
          m.clubId === clubId && m.userId === currentUser.id
            ? { ...m, muted: level === 'muted', alertLevel: level }
            : m,
        ),
      );
      showToast(
        level === 'all'
          ? 'All club notices enabled.'
          : level === 'pinned_only'
            ? 'Only pinned notices & events will alert you.'
            : 'Club alerts muted.',
      );
    },
    [currentUser, showToast, supabaseUserId],
  );

  const updateQuietHours = useCallback(
    (next: QuietHours) => {
      setQuietHours(next);
      saveJson(QUIET_HOURS_STORAGE_KEY, next);
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.updateQuietHours(supabaseUserId, next);
      }
      showToast(
        next.enabled
          ? `Quiet hours saved (${next.start}–${next.end} IST).`
          : 'Quiet hours turned off.',
      );
    },
    [showToast, supabaseUserId],
  );

  const decideMember = useCallback(
    (clubId: string, userId: string, approve: boolean) => {
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.decideMember(clubId, userId, approve).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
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
    [hydrateFromSupabase, showToast, supabaseUserId],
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
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.cancelRegistration(registrationId).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
      showToast('Registration cancelled.');
      return { ok: true };
    },
    [events, hydrateFromSupabase, registrations, showToast, supabaseUserId],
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
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.submitUtr(registrationId, utr).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
      showToast('UTR sent for review.');
      return { ok: true };
    },
    [hydrateFromSupabase, registrations, showToast, supabaseUserId],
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
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.reviewPayment(registrationId, approve, reason).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
      addAudit(approve ? 'approved_payment' : 'rejected_payment', `${target.userName} (${target.utr ?? 'no UTR'})`);
      showToast(approve ? 'Payment confirmed.' : 'Payment rejected.');
    },
    [addAudit, hydrateFromSupabase, registrations, showToast, supabaseUserId],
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
      attachments?: PostAttachment[];
      isPinned?: boolean;
      poll?: PostPoll | null;
      scheduledFor?: string | null;
    }) => {
      const club = clubs.find((c) => c.id === params.clubId);
      if (!club) return;
      const attachments = params.attachments ?? [];
      const primaryImage =
        params.imageUrl ?? attachments.find((a) => a.kind === 'image')?.url ?? null;
      const primaryImageName =
        params.imageName ?? attachments.find((a) => a.kind === 'image')?.name ?? null;
      const isFutureScheduled = Boolean(
        params.scheduledFor && new Date(params.scheduledFor).getTime() > Date.now(),
      );
      const nowIso = new Date().toISOString();
      const hasImage = Boolean(primaryImage);
      const newPost: Post = {
        id: `post-${Date.now()}`,
        clubId: club.id,
        editionId: null,
        hostName: club.name,
        hostSlug: club.slug,
        authorName: currentUser?.fullName ?? 'Coordinator',
        title: params.title.trim(),
        body: params.body.trim(),
        imageUrl: primaryImage,
        imageName: primaryImageName,
        imageIsPrivate: params.audience === 'members' && hasImage,
        attachments: attachments.map((a) => ({
          ...a,
          isPrivate: params.audience === 'members',
        })),
        subClub: params.subClub || null,
        audience: params.audience,
        isPinned: Boolean(params.isPinned),
        poll: params.poll ?? null,
        scheduledFor: isFutureScheduled ? params.scheduledFor ?? null : null,
        publishedAt: isFutureScheduled ? null : nowIso,
        createdAt: nowIso,
        updatedAt: null,
        deletedAt: null,
      };
      setPosts((prev) => [newPost, ...prev]);
      if (backendApi.isReady && supabaseUserId) {
        void (async () => {
          const created = await backendApi.createClubNotice({
            clubId: club.id,
            title: params.title.trim(),
            body: params.body.trim(),
            audience: params.audience,
            isPinned: Boolean(params.isPinned),
            pollQuestion: params.poll?.question ?? null,
            pollOptions: params.poll?.options ?? null,
            scheduledFor: isFutureScheduled ? params.scheduledFor ?? null : null,
            publishedAt: isFutureScheduled ? null : nowIso,
          });
          if (created.error || !created.data) {
            showToast(created.error?.message ?? 'Could not save notice to server.');
            return;
          }
          const bucket = params.audience === 'members' ? 'private-media' : 'media';
          const uploadedAttachments: PostAttachment[] = [];
          let firstImagePath: string | null = null;

          for (let i = 0; i < attachments.length; i += 1) {
            const att = attachments[i];
            if (!att.url.startsWith('data:')) {
              uploadedAttachments.push(att);
              continue;
            }
            const ext = att.kind === 'pdf' ? 'pdf' : 'webp';
            const path =
              params.audience === 'members'
                ? `posts/${created.data.id}/${att.kind}-${i + 1}.${ext}`
                : `clubs/${club.id}/${created.data.id}-${att.kind}-${i + 1}.${ext}`;
            const uploaded = await backendApi.uploadImage({
              bucket,
              path,
              blob: dataUrlToBlob(att.url),
            });
            if (uploaded.path && uploaded.url) {
              if (att.kind === 'image' && !firstImagePath) firstImagePath = uploaded.path;
              uploadedAttachments.push({
                ...att,
                url: uploaded.url,
                isPrivate: params.audience === 'members',
              });
            }
          }

          if (!firstImagePath && params.imageUrl && params.imageUrl.startsWith('data:')) {
            const path =
              params.audience === 'members'
                ? `posts/${created.data.id}/photo.webp`
                : `clubs/${club.id}/${created.data.id}.webp`;
            const uploaded = await backendApi.uploadImage({
              bucket,
              path,
              blob: dataUrlToBlob(params.imageUrl),
            });
            if (uploaded.path) firstImagePath = uploaded.path;
          }

          if (firstImagePath || uploadedAttachments.length > 0) {
            await backendApi.updatePost(created.data.id, {
              ...(firstImagePath ? { image_path: firstImagePath } : {}),
              ...(uploadedAttachments.length > 0 ? { attachments: uploadedAttachments } : {}),
            });
          }
          void hydrateFromSupabase(supabaseUserId, false);
        })();
      }
      triggerHaptic('success');
      showToast(
        isFutureScheduled
          ? 'Notice scheduled — hidden from students until publish time.'
          : params.audience === 'members'
            ? 'Members-only notice published.'
            : 'Public notice published.',
      );
    },
    [clubs, currentUser, hydrateFromSupabase, showToast, supabaseUserId],
  );

  const publishScheduledPost = useCallback(
    (postId: string) => {
      const nowIso = new Date().toISOString();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, scheduledFor: null, publishedAt: nowIso } : p,
        ),
      );
      if (backendApi.isReady && supabaseUserId) {
        void backendApi
          .updatePost(postId, { scheduled_for: null, published_at: nowIso })
          .then(({ error }) => {
            if (error) showToast(error.message);
          });
      }
      triggerHaptic('success');
      showToast('Scheduled notice published now.');
    },
    [showToast, supabaseUserId],
  );

  const togglePinPost = useCallback(
    (postId: string) => {
      const target = posts.find((p) => p.id === postId);
      const nextPinned = target ? !target.isPinned : true;
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, isPinned: nextPinned } : p)),
      );
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.togglePinPost(postId, nextPinned).then(({ error }) => {
          if (error) showToast(error.message);
        });
      }
      triggerHaptic('light');
      showToast('Pin updated.');
    },
    [posts, showToast, supabaseUserId],
  );

  const votePoll = useCallback(
    (postId: string, optionIndex: number) => {
      if (!currentUser) return;
      const previousChoice = posts.find((p) => p.id === postId)?.poll?.votes[currentUser.id];
      setPosts((prev) =>
        prev.map((p) => {
          if (p.id !== postId || !p.poll) return p;
          if (optionIndex < 0 || optionIndex >= p.poll.options.length) return p;
          return {
            ...p,
            poll: {
              ...p.poll,
              votes: {
                ...p.poll.votes,
                [currentUser.id]: optionIndex,
              },
            },
          };
        }),
      );
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.votePoll(postId, supabaseUserId, optionIndex).then(({ error }) => {
          if (error) {
            setPosts((prev) =>
              prev.map((p) => {
                if (p.id !== postId || !p.poll) return p;
                const nextVotes =
                  previousChoice === undefined
                    ? Object.fromEntries(Object.entries(p.poll.votes).filter(([k]) => k !== currentUser.id))
                    : { ...p.poll.votes, [currentUser.id]: previousChoice };
                return { ...p, poll: { ...p.poll, votes: nextVotes } };
              }),
            );
            showToast('Vote not saved. Try again?', {
              label: 'Retry',
              onClick: () => {
                void backendApi.votePoll(postId, supabaseUserId, optionIndex).then(({ error: retryErr }) => {
                  if (!retryErr) {
                    setPosts((prev) =>
                      prev.map((p) =>
                        p.id === postId && p.poll
                          ? { ...p, poll: { ...p.poll, votes: { ...p.poll.votes, [currentUser.id]: optionIndex } } }
                          : p,
                      ),
                    );
                  } else {
                    showToast('Still offline — try again later.');
                  }
                });
              },
            });
          }
        });
      }
      triggerHaptic('light');
    },
    [currentUser, posts, showToast, supabaseUserId],
  );

  const remindUnread = useCallback(
    (postId: string) => {
      const post = posts.find((p) => p.id === postId);
      if (!post || !post.clubId) return;
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.remindUnread(postId).then(({ data, error }) => {
          if (error) showToast(error.message);
          else showToast(`Reminder sent to ${Number(data ?? 0)} unread member(s).`);
        });
        triggerHaptic('medium');
        return;
      }
      const approvedMembers = memberships.filter(
        (m) => m.clubId === post.clubId && m.status === 'approved',
      );
      const readUserIds = new Set(
        readReceipts.filter((r) => r.postId === postId).map((r) => r.userId),
      );
      const unreadMembers = approvedMembers.filter((m) => !readUserIds.has(m.userId));
      if (unreadMembers.length === 0) {
        showToast('Every enrolled member has already read this notice.');
        return;
      }
      setNotifications((prev) => [
        {
          id: `notif-remind-${Date.now()}`,
          title: `Reminder: ${post.title}`,
          body: `${post.hostName} asked unread members to review and confirm this notice.`,
          url: `/clubs/${post.hostSlug}`,
          readAt: null,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ]);
      triggerHaptic('medium');
      showToast(`Reminder sent to ${unreadMembers.length} unread member(s).`);
    },
    [memberships, posts, readReceipts, showToast, supabaseUserId],
  );

  const toggleCheckIn = useCallback(
    (registrationId: string) => {
      setRegistrations((prev) =>
        prev.map((r) =>
          r.id === registrationId
            ? { ...r, checkedInAt: r.checkedInAt ? null : new Date().toISOString() }
            : r,
        ),
      );
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.toggleCheckIn(registrationId).then(({ error }) => {
          if (error) showToast(error.message);
        });
      }
      triggerHaptic('success');
      showToast('Attendance updated.');
    },
    [showToast, supabaseUserId],
  );

  const refreshData = useCallback(() => {
    if (backendApi.isReady) {
      void hydrateFromSupabase(supabaseUserId, true);
      return;
    }
    showToast('Up to date.');
  }, [hydrateFromSupabase, showToast, supabaseUserId]);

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
      if (backendApi.isReady && supabaseUserId) {
        void backendApi
          .updatePost(postId, {
            title: title.trim(),
            body: body.trim(),
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) showToast(error.message);
          });
      }
    },
    [showToast, supabaseUserId],
  );

  const deletePost = useCallback(
    (postId: string) => {
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, deletedAt: new Date().toISOString() } : p)),
      );
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.deletePost(postId).then(({ error }) => {
          if (error) showToast(error.message);
        });
      }
      showToast('Notice deleted.');
    },
    [showToast, supabaseUserId],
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
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.createReply(postId, supabaseUserId, body).then(({ error }) => {
          if (error) showToast(error.message);
          else void hydrateFromSupabase(supabaseUserId, false);
        });
      }
      showToast('Reply posted.');
    },
    [currentUser, hydrateFromSupabase, role, showToast, supabaseUserId],
  );

  const deleteReply = useCallback(
    (replyId: string) => {
      setReplies((prev) => prev.filter((r) => r.id !== replyId));
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.deleteReply(replyId).then(({ error }) => {
          if (error) showToast(error.message);
        });
      }
      showToast('Reply deleted.');
    },
    [showToast, supabaseUserId],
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
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.markPostRead(postId, supabaseUserId).then(({ error }) => {
          if (error) {
            setReadReceipts((prev) =>
              prev.filter((r) => !(r.postId === postId && r.userId === currentUser.id)),
            );
            showToast('Could not mark read.', {
              label: 'Retry',
              onClick: () => {
                void backendApi.markPostRead(postId, supabaseUserId).then(({ error: retryErr }) => {
                  if (!retryErr) {
                    setReadReceipts((prev) =>
                      prev.some((r) => r.postId === postId && r.userId === currentUser.id)
                        ? prev
                        : [
                            ...prev,
                            {
                              postId,
                              userId: currentUser.id,
                              userName: currentUser.fullName || currentUser.enrolmentNo || 'Student',
                              readAt: new Date().toISOString(),
                            },
                          ],
                    );
                  } else {
                    showToast('Still offline — try again later.');
                  }
                });
              },
            });
          }
        });
      }
      showToast('Marked as read.');
    },
    [currentUser, showToast, supabaseUserId],
  );

  const markAllPostsRead = useCallback(
    (postIds: string[]) => {
      if (!currentUser || postIds.length === 0) return;
      const now = new Date().toISOString();
      const targetSet = new Set(postIds);
      const addedIds: string[] = [];
      setReadReceipts((prev) => {
        const existing = new Set(
          prev.filter((r) => r.userId === currentUser.id).map((r) => r.postId),
        );
        const additions: PostReadReceipt[] = [];
        for (const id of targetSet) {
          if (!existing.has(id)) {
            addedIds.push(id);
            additions.push({
              postId: id,
              userId: currentUser.id,
              userName: currentUser.fullName || currentUser.enrolmentNo || 'Student',
              readAt: now,
            });
          }
        }
        return additions.length > 0 ? [...prev, ...additions] : prev;
      });
      if (addedIds.length === 0) return;
      if (backendApi.isReady && supabaseUserId) {
        void Promise.all(addedIds.map((id) => backendApi.markPostRead(id, supabaseUserId))).then(
          (results) => {
            if (results.some((r) => r.error)) {
              showToast('Some read receipts failed to sync.');
            }
          },
        );
      }
      triggerHaptic('success');
      showToast(`Marked ${addedIds.length} ${addedIds.length === 1 ? 'notice' : 'notices'} as read.`);
    },
    [currentUser, showToast, supabaseUserId],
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

  const markNotificationRead = useCallback(
    (id: string) => {
      setNotifications((prev) =>
        prev.map((item) => (item.id === id ? { ...item, readAt: new Date().toISOString() } : item)),
      );
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.markNotificationRead(id);
      }
    },
    [supabaseUserId],
  );

  const markAllNotificationsRead = useCallback(() => {
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((item) => ({ ...item, readAt: item.readAt ?? now })));
    if (backendApi.isReady && supabaseUserId) {
      void backendApi.markAllNotificationsRead(supabaseUserId);
    }
    showToast('All caught up.');
  }, [showToast, supabaseUserId]);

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
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.submitReport(targetType, targetId, reason.trim() || 'Flagged for review');
      }
      showToast('Report sent to admin.');
    },
    [currentUser, reportedKeys, showToast, supabaseUserId],
  );

  const resolveReport = useCallback(
    (reportId: string) => {
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, resolved: true } : r)));
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.resolveReport(reportId, supabaseUserId);
      }
      addAudit('resolved_report', reportId);
      showToast('Report marked resolved.');
    },
    [addAudit, showToast, supabaseUserId],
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

  const toggleBookmark = useCallback(
    (targetType: 'post' | 'event', targetId: string) => {
      if (!currentUser) {
        showToast('Sign in to save notices and events.');
        return;
      }
      const exists = bookmarks.some(
        (b) => b.targetType === targetType && b.targetId === targetId,
      );
      const next = exists
        ? bookmarks.filter((b) => !(b.targetType === targetType && b.targetId === targetId))
        : [{ targetType, targetId, createdAt: new Date().toISOString() }, ...bookmarks];
      setBookmarks(next);
      saveJson(BOOKMARKS_STORAGE_KEY, next);
      if (backendApi.isReady && supabaseUserId) {
        void (exists
          ? backendApi.removeBookmark(supabaseUserId, targetType, targetId)
          : backendApi.addBookmark(supabaseUserId, targetType, targetId));
      }
      triggerHaptic('light');
      showToast(exists ? 'Removed from Saved.' : 'Saved to Me -> Saved.');
    },
    [bookmarks, currentUser, showToast, supabaseUserId],
  );

  const isBookmarked = useCallback(
    (targetType: 'post' | 'event', targetId: string) =>
      bookmarks.some((b) => b.targetType === targetType && b.targetId === targetId),
    [bookmarks],
  );

  const submitEventFeedback = useCallback(
    (eventId: string, rating: number, comment: string) => {
      if (!currentUser) {
        showToast('Sign in to leave event feedback.');
        return;
      }
      const cleanRating = Math.min(5, Math.max(1, Math.round(rating)));
      const cleanComment = comment.trim().slice(0, 600);
      const existing = eventFeedback.find(
        (f) => f.eventId === eventId && f.userId === currentUser.id,
      );
      const nextItem: EventFeedbackItem = {
        id: existing?.id ?? `fb-${Date.now()}`,
        eventId,
        userId: currentUser.id,
        userName: currentUser.fullName,
        rating: cleanRating,
        comment: cleanComment,
        createdAt: new Date().toISOString(),
      };
      const next = [
        nextItem,
        ...eventFeedback.filter((f) => !(f.eventId === eventId && f.userId === currentUser.id)),
      ];
      setEventFeedback(next);
      saveJson(EVENT_FEEDBACK_STORAGE_KEY, next);
      if (backendApi.isReady && supabaseUserId) {
        void backendApi.submitEventFeedback(supabaseUserId, eventId, cleanRating, cleanComment);
      }
      triggerHaptic('success');
      showToast(existing ? 'Feedback updated.' : 'Thanks for your feedback!');
    },
    [currentUser, eventFeedback, showToast, supabaseUserId],
  );

  const deleteAccount = useCallback(() => {
    if (backendApi.isReady && supabaseUserId) {
      void backendApi.deleteAccount().then(({ error }) => {
        if (error) showToast(error.message);
      });
    }
    const uid = currentUser?.id;
    if (uid) {
      setMemberships((prev) => prev.filter((m) => m.userId !== uid));
      setReplies((prev) => prev.filter((r) => r.authorId !== uid));
      setReadReceipts((prev) => prev.filter((r) => r.userId !== uid));
      setRegistrations((prev) => prev.filter((r) => r.userId !== uid));
      setRoleRequests((prev) => prev.filter((r) => r.userId !== uid));
    }
    setSupabaseUserId(null);
    setOrganiserEditionIds([]);
    setCurrentUser(null);
    saveJson(USER_STORAGE_KEY, null);
    showToast('Account deleted. All personal data removed.');
  }, [currentUser?.id, showToast, supabaseUserId]);

  const value: AppContextValue = {
    role,
    currentUser,
    themeMode,
    darkMode,
    setThemeMode,
    cycleThemeMode,
    toast,
    toastAction,
    showToast,
    clearToast,
    isHydrating,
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
    bookmarks,
    eventFeedback,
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
    setClubAlertLevel,
    quietHours,
    isQuietNow,
    updateQuietHours,
    decideMember,
    assignCoordinator,
    removeCoordinator,
    registerForEvent,
    cancelRegistration,
    submitUtr,
    reviewPayment,
    toggleCheckIn,
    toggleBookmark,
    isBookmarked,
    submitEventFeedback,
    createPost,
    publishScheduledPost,
    editPost,
    togglePinPost,
    votePoll,
    remindUnread,
    deletePost,
    addReply,
    deleteReply,
    markPostRead,
    markAllPostsRead,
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
    refreshData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

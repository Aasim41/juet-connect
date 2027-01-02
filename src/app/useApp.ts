import { createContext, useContext } from 'react';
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

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface AppContextValue {
  role: UserRole;
  currentUser: Profile | null;
  themeMode: ThemeMode;
  darkMode: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  cycleThemeMode: () => void;
  toast: string | null;
  toastAction: ToastAction | null;
  showToast: (message: string, action?: ToastAction) => void;
  clearToast: () => void;
  isHydrating: boolean;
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
  bookmarks: BookmarkItem[];
  eventFeedback: EventFeedbackItem[];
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
  setClubAlertLevel: (clubId: string, level: ClubAlertLevel) => void;
  quietHours: QuietHours;
  isQuietNow: boolean;
  updateQuietHours: (next: QuietHours) => void;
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
  toggleCheckIn: (registrationId: string) => void;
  toggleBookmark: (targetType: 'post' | 'event', targetId: string) => void;
  isBookmarked: (targetType: 'post' | 'event', targetId: string) => boolean;
  submitEventFeedback: (eventId: string, rating: number, comment: string) => void;
  createPost: (params: {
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
  }) => void;
  publishScheduledPost: (postId: string) => void;
  editPost: (
    postId: string,
    title: string,
    body: string,
    imageUrl?: string | null,
    imageName?: string | null,
  ) => void;
  togglePinPost: (postId: string) => void;
  votePoll: (postId: string, optionIndex: number) => void;
  remindUnread: (postId: string) => void;
  deletePost: (postId: string) => void;
  addReply: (postId: string, body: string) => void;
  deleteReply: (replyId: string) => void;
  markPostRead: (postId: string) => void;
  markAllPostsRead: (postIds: string[]) => void;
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
  refreshData: () => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

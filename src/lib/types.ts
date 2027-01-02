export type UserRole = 'visitor' | 'student' | 'coordinator' | 'organiser' | 'admin';
export type RequestedRole = 'member' | 'coordinator' | 'organiser';

export interface RoleRequest {
  id: string;
  userId: string;
  userName: string;
  email: string;
  enrolmentNo: string | null;
  requestedRole: 'coordinator' | 'organiser';
  targetId: string;
  targetName: string;
  status: 'pending' | 'approved' | 'declined';
  createdAt: string;
}

export type ListViewState = 'ready' | 'loading' | 'empty' | 'error';

export type JoinPolicy = 'open' | 'approval';
export type MemberStatus = 'pending' | 'approved';
export type MemberRole = 'member' | 'coordinator';

export type EditionStatus = 'draft' | 'published' | 'archived';
export type EventKind = 'event' | 'workshop' | 'activity';
export type EventStatus = 'draft' | 'published' | 'cancelled';
export type FeeBasis = 'person' | 'team';

export type RegistrationStatus =
  | 'awaiting_payment'
  | 'under_review'
  | 'confirmed'
  | 'rejected'
  | 'cancelled';

export type PostAudience = 'public' | 'members';

export type PosterIcon =
  | 'code'
  | 'rocket'
  | 'camera'
  | 'music'
  | 'mic'
  | 'terminal'
  | 'cpu'
  | 'award';

export interface Profile {
  id: string;
  fullName: string;
  email: string;
  enrolmentNo: string | null;
  branch: string | null;
  year: number | null;
  phone: string | null;
  isAdmin: boolean;
  isSuspended: boolean;
  onboarded: boolean;
  requestedRole?: RequestedRole;
}

export interface Club {
  id: string;
  slug: string;
  name: string;
  parentBody?: string | null;
  subClubs?: string[];
  category: string;
  summary: string;
  about: string;
  logoText: string;
  logoColor: string;
  logoUrl?: string | null;
  instagramHandle?: string | null;
  instagramUrl?: string | null;
  highlights?: string[];
  joinPolicy: JoinPolicy;
  isActive: boolean;
  memberCount: number;
}

export type ClubAlertLevel = 'all' | 'pinned_only' | 'muted';

export interface QuietHours {
  enabled: boolean;
  start: string;
  end: string;
}

export interface ClubMembership {
  clubId: string;
  userId: string;
  userName: string;
  enrolmentNo: string | null;
  branch: string | null;
  year: number | null;
  role: MemberRole;
  status: MemberStatus;
  muted: boolean;
  alertLevel?: ClubAlertLevel;
  joinedAt: string;
}

export interface FestTheme {
  primary: string;
  accent: string;
}

export interface Fest {
  id: string;
  slug: string;
  name: string;
  about: string;
}

export interface FestEdition {
  id: string;
  festId: string;
  festSlug: string;
  festName: string;
  year: number;
  themeName: string;
  tagline: string;
  theme: FestTheme;
  bannerLabel: string;
  logoUrl?: string | null;
  venue: string;
  startsOn: string;
  endsOn: string;
  status: EditionStatus;
}

export interface CustomQuestion {
  id: string;
  type: 'text' | 'choice' | 'checkbox';
  label: string;
  required: boolean;
  options?: string[];
  maxLength?: number;
}

export interface EventItem {
  id: string;
  clubId: string | null;
  editionId: string | null;
  hostName: string;
  hostSlug: string;
  kind: EventKind;
  title: string;
  description: string;
  posterColor: string;
  posterIcon: PosterIcon;
  bannerUrl?: string | null;
  bannerName?: string | null;
  subClub?: string | null;
  venue: string;
  startsAt: string;
  endsAt: string;
  regOpensAt: string;
  regClosesAt: string;
  capacity: number | null;
  registeredCount: number;
  teamMin: number;
  teamMax: number;
  feePaise: number;
  feeBasis: FeeBasis;
  upiId: string | null;
  upiPayeeName: string | null;
  questions: CustomQuestion[];
  membersOnly: boolean;
  status: EventStatus;
  cancelReason: string | null;
}

export interface Team {
  id: string;
  eventId: string;
  name: string;
  joinCode: string;
  leaderId: string;
  paymentStatus: 'awaiting_payment' | 'under_review' | 'confirmed' | 'rejected' | null;
  utr: string | null;
  rejectReason: string | null;
  members: Array<{
    userId: string;
    fullName: string;
    branch: string | null;
    year: number | null;
    isLeader: boolean;
  }>;
}

export interface Registration {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  enrolmentNo: string | null;
  branch: string | null;
  year: number | null;
  email: string;
  phone: string | null;
  teamId: string | null;
  answers: Record<string, string | boolean>;
  status: RegistrationStatus;
  utr: string | null;
  rejectReason: string | null;
  expiresAt: string | null;
  checkedInAt?: string | null;
  createdAt: string;
}

export interface PostPoll {
  question: string;
  options: string[];
  votes: Record<string, number>;
}

export interface PostAttachment {
  id: string;
  kind: 'image' | 'pdf';
  url: string;
  name: string;
  sizeBytes?: number;
  isPrivate?: boolean;
}

export interface Post {
  id: string;
  clubId: string | null;
  editionId: string | null;
  hostName: string;
  hostSlug: string;
  authorName: string;
  title: string;
  body: string;
  imageUrl?: string | null;
  imageName?: string | null;
  imageIsPrivate: boolean;
  attachments?: PostAttachment[];
  subClub?: string | null;
  audience: PostAudience;
  isPinned?: boolean;
  poll?: PostPoll | null;
  scheduledFor?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  updatedAt: string | null;
  deletedAt: string | null;
}

export interface PostReply {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorRole?: 'student' | 'coordinator' | 'organiser' | 'admin';
  body: string;
  createdAt: string;
}

export interface PostReadReceipt {
  postId: string;
  userId: string;
  userName: string;
  readAt: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  url: string;
  readAt: string | null;
  createdAt: string;
}

export interface ReportItem {
  id: string;
  targetType: 'post' | 'event';
  targetId: string;
  targetTitle: string;
  reporterName: string;
  reason: string;
  resolved: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  actorName: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface AppSettings {
  allowedEmailDomains: string[];
}

export interface BookmarkItem {
  targetType: 'post' | 'event';
  targetId: string;
  createdAt: string;
}

export interface EventFeedbackItem {
  id: string;
  eventId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

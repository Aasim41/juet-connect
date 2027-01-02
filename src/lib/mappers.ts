import { INITIAL_CLUBS, INITIAL_EDITIONS } from './campusData';
import type {
  AppNotification,
  AuditLogEntry,
  Club,
  ClubAlertLevel,
  ClubMembership,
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
  PosterIcon,
  Profile,
  Registration,
  RegistrationStatus,
  ReportItem,
  RoleRequest,
} from './types';

export interface DbProfile {
  id: string;
  full_name: string;
  email: string;
  enrolment_no: string | null;
  branch: string | null;
  year: number | null;
  phone: string | null;
  is_admin: boolean;
  is_suspended: boolean;
  onboarded: boolean;
}

export interface DbClub {
  id: string;
  slug: string;
  name: string;
  parent_body: string | null;
  sub_clubs: string[] | null;
  category: string | null;
  summary: string;
  about: string | null;
  logo_path: string | null;
  instagram_url: string | null;
  highlights: string[] | null;
  member_count: number;
  join_policy: 'open' | 'approval';
  is_active: boolean;
}

export interface DbFest {
  id: string;
  slug: string;
  name: string;
  about: string | null;
}

export interface DbFestEdition {
  id: string;
  fest_id: string;
  year: number;
  theme_name: string;
  tagline: string | null;
  theme: { primary?: string; accent?: string } | null;
  banner_path: string | null;
  logo_path: string | null;
  venue: string | null;
  starts_on: string | null;
  ends_on: string | null;
  status: 'draft' | 'published' | 'archived';
}

export interface DbEvent {
  id: string;
  club_id: string | null;
  edition_id: string | null;
  kind: EventKind;
  title: string;
  description: string | null;
  poster_path: string | null;
  sub_club: string | null;
  venue: string | null;
  starts_at: string;
  ends_at: string;
  reg_opens_at: string;
  reg_closes_at: string;
  capacity: number | null;
  team_min: number;
  team_max: number;
  fee_paise: number;
  fee_basis: 'person' | 'team';
  upi_id: string | null;
  upi_payee_name: string | null;
  questions: EventItem['questions'] | null;
  members_only: boolean;
  status: EventItem['status'];
  cancel_reason: string | null;
}

export interface DbVisiblePost {
  id: string;
  club_id: string | null;
  edition_id: string | null;
  host_name: string;
  host_slug: string;
  author_name: string;
  title: string;
  body: string;
  image_path: string | null;
  attachments?: PostAttachment[] | null;
  audience: PostAudience;
  is_pinned: boolean;
  poll_question: string | null;
  poll_options: string[] | null;
  scheduled_for?: string | null;
  published_at?: string | null;
  created_at: string;
  updated_at: string | null;
  deleted_at: string | null;
}

export interface DbVisibleReply {
  id: string;
  post_id: string;
  author_id: string;
  author_name: string;
  author_role: 'student' | 'coordinator' | 'organiser' | 'admin' | null;
  body: string;
  created_at: string;
}

export interface DbPostRead {
  post_id: string;
  user_id: string;
  user_name: string;
  read_at: string;
}

export interface DbPollVote {
  post_id: string;
  user_id: string;
  option_index: number;
}

export interface DbClubMemberRow {
  club_id: string;
  user_id: string;
  user_name?: string;
  enrolment_no?: string | null;
  branch?: string | null;
  year?: number | null;
  role: 'member' | 'coordinator';
  status: 'pending' | 'approved';
  muted: boolean;
  alert_level?: ClubAlertLevel | null;
  joined_at: string;
}

export interface DbRegistrationRow {
  id: string;
  event_id: string;
  user_id: string;
  team_id: string | null;
  answers: Record<string, string | boolean> | null;
  status: RegistrationStatus;
  utr: string | null;
  reject_reason: string | null;
  expires_at: string | null;
  checked_in_at?: string | null;
  created_at: string;
}

export interface DbNotificationRow {
  id: string;
  title: string;
  body: string;
  url: string;
  read_at: string | null;
  created_at: string;
}

export interface DbRoleRequestRow {
  id: string;
  user_id: string;
  user_name?: string;
  email?: string;
  enrolment_no?: string | null;
  requested_role: 'coordinator' | 'organiser';
  club_id: string | null;
  edition_id: string | null;
  target_name?: string;
  status: 'pending' | 'approved' | 'declined';
  created_at: string;
}

export interface DbReportRow {
  id: string;
  post_id: string | null;
  event_id: string | null;
  reason: string;
  resolved: boolean;
  created_at: string;
}

export interface DbAuditRow {
  id: number;
  actor_id: string | null;
  action: string;
  target: string | null;
  created_at: string;
}

const CLUB_META_BY_SLUG = new Map(INITIAL_CLUBS.map((c) => [c.slug, c]));
const EDITION_META_BY_KEY = new Map(INITIAL_EDITIONS.map((e) => [`${e.festSlug}:${e.year}`, e]));

export function mapDbProfile(row: DbProfile): Profile {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    enrolmentNo: row.enrolment_no,
    branch: row.branch,
    year: row.year,
    phone: row.phone,
    isAdmin: row.is_admin,
    isSuspended: row.is_suspended,
    onboarded: row.onboarded,
  };
}

export function mapDbClub(row: DbClub): Club {
  const local = CLUB_META_BY_SLUG.get(row.slug);
  const words = row.name.trim().split(/\s+/);
  const fallbackLogoText = words.map((w) => w[0]?.toUpperCase() ?? '').join('').slice(0, 2) || 'CL';
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    parentBody: row.parent_body ?? local?.parentBody ?? null,
    subClubs: row.sub_clubs && row.sub_clubs.length > 0 ? row.sub_clubs : local?.subClubs,
    category: row.category ?? local?.category ?? 'Tech',
    summary: row.summary,
    about: row.about ?? local?.about ?? row.summary,
    logoText: local?.logoText ?? fallbackLogoText,
    logoColor: local?.logoColor ?? '#1b4d3e',
    logoUrl: row.logo_path ?? local?.logoUrl ?? null,
    instagramHandle: local?.instagramHandle ?? null,
    instagramUrl: row.instagram_url ?? local?.instagramUrl ?? null,
    highlights: row.highlights && row.highlights.length > 0 ? row.highlights : local?.highlights,
    joinPolicy: row.join_policy,
    isActive: row.is_active,
    memberCount: row.member_count,
  };
}

export function mapDbFest(row: DbFest): Fest {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    about: row.about ?? '',
  };
}

export function mapDbEdition(row: DbFestEdition, festById: Map<string, Fest>): FestEdition {
  const fest = festById.get(row.fest_id);
  const festSlug = fest?.slug ?? '';
  const festName = fest?.name ?? 'Fest';
  const local = EDITION_META_BY_KEY.get(`${festSlug}:${row.year}`);
  const theme: FestTheme = {
    primary: row.theme?.primary ?? local?.theme.primary ?? '#1b4d3e',
    accent: row.theme?.accent ?? local?.theme.accent ?? '#c2841f',
  };
  return {
    id: row.id,
    festId: row.fest_id,
    festSlug,
    festName,
    year: row.year,
    themeName: row.theme_name,
    tagline: row.tagline ?? local?.tagline ?? '',
    theme,
    bannerLabel: local?.bannerLabel ?? `${festName} ${row.year}`,
    logoUrl: row.logo_path ?? local?.logoUrl ?? null,
    venue: row.venue ?? local?.venue ?? 'JUET Campus, Guna',
    startsOn: row.starts_on ?? local?.startsOn ?? '',
    endsOn: row.ends_on ?? local?.endsOn ?? '',
    status: row.status,
  };
}

export function mapDbEvent(
  row: DbEvent,
  clubById: Map<string, Club>,
  editionById: Map<string, FestEdition>,
  countByEventId: Map<string, number>,
): EventItem {
  const club = row.club_id ? clubById.get(row.club_id) : undefined;
  const edition = row.edition_id ? editionById.get(row.edition_id) : undefined;
  const posterIcon: PosterIcon =
    row.kind === 'workshop' ? 'terminal' : row.kind === 'activity' ? 'award' : 'rocket';
  return {
    id: row.id,
    clubId: row.club_id,
    editionId: row.edition_id,
    hostName: club ? club.name : edition ? `${edition.festName} ${edition.year}` : 'Campus',
    hostSlug: club ? club.slug : edition ? `${edition.festSlug}/${edition.year}` : '',
    kind: row.kind,
    title: row.title,
    description: row.description ?? '',
    posterColor: club ? club.logoColor : edition ? edition.theme.primary : '#1b4d3e',
    posterIcon,
    bannerUrl: row.poster_path,
    bannerName: null,
    subClub: row.sub_club,
    venue: row.venue ?? 'JUET Campus, Guna',
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    regOpensAt: row.reg_opens_at,
    regClosesAt: row.reg_closes_at,
    capacity: row.capacity,
    registeredCount: countByEventId.get(row.id) ?? 0,
    teamMin: row.team_min,
    teamMax: row.team_max,
    feePaise: row.fee_paise,
    feeBasis: row.fee_basis,
    upiId: row.upi_id,
    upiPayeeName: row.upi_payee_name,
    questions: row.questions ?? [],
    membersOnly: false,
    status: row.status,
    cancelReason: row.cancel_reason,
  };
}

export function mapDbPost(
  row: DbVisiblePost,
  votesByPostId: Map<string, Record<string, number>>,
  imageUrl: string | null,
): Post {
  let poll: PostPoll | null = null;
  if (row.poll_question && row.poll_options && row.poll_options.length >= 2) {
    poll = {
      question: row.poll_question,
      options: row.poll_options,
      votes: votesByPostId.get(row.id) ?? {},
    };
  }
  return {
    id: row.id,
    clubId: row.club_id,
    editionId: row.edition_id,
    hostName: row.host_name,
    hostSlug: row.host_slug,
    authorName: row.author_name,
    title: row.title,
    body: row.body,
    imageUrl,
    imageName: row.image_path ? row.image_path.split('/').pop() ?? null : null,
    imageIsPrivate: row.audience === 'members' && Boolean(row.image_path),
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    audience: row.audience,
    isPinned: row.is_pinned,
    poll,
    scheduledFor: row.scheduled_for ?? null,
    publishedAt: row.published_at ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

export function mapDbReply(row: DbVisibleReply): PostReply {
  return {
    id: row.id,
    postId: row.post_id,
    authorId: row.author_id,
    authorName: row.author_name,
    authorRole: row.author_role ?? 'student',
    body: row.body,
    createdAt: row.created_at,
  };
}

export function mapDbReadReceipt(row: DbPostRead): PostReadReceipt {
  return {
    postId: row.post_id,
    userId: row.user_id,
    userName: row.user_name,
    readAt: row.read_at,
  };
}

export function mapDbClubMember(
  row: DbClubMemberRow,
  currentProfile: Profile | null,
): ClubMembership {
  const isSelf = currentProfile && row.user_id === currentProfile.id;
  return {
    clubId: row.club_id,
    userId: row.user_id,
    userName: row.user_name ?? (isSelf ? currentProfile.fullName : 'Student'),
    enrolmentNo: row.enrolment_no ?? (isSelf ? currentProfile.enrolmentNo : null),
    branch: row.branch ?? (isSelf ? currentProfile.branch : null),
    year: row.year ?? (isSelf ? currentProfile.year : null),
    role: row.role,
    status: row.status,
    muted: row.muted,
    alertLevel: row.alert_level ?? (row.muted ? 'muted' : 'all'),
    joinedAt: row.joined_at,
  };
}

export function mapDbRegistration(
  row: DbRegistrationRow,
  currentProfile: Profile | null,
): Registration {
  const isSelf = currentProfile && row.user_id === currentProfile.id;
  return {
    id: row.id,
    eventId: row.event_id,
    userId: row.user_id,
    userName: isSelf ? currentProfile.fullName : 'Student',
    enrolmentNo: isSelf ? currentProfile.enrolmentNo : null,
    branch: isSelf ? currentProfile.branch : null,
    year: isSelf ? currentProfile.year : null,
    email: isSelf ? currentProfile.email : '',
    phone: isSelf ? currentProfile.phone : null,
    teamId: row.team_id,
    answers: row.answers ?? {},
    status: row.status,
    utr: row.utr,
    rejectReason: row.reject_reason,
    expiresAt: row.expires_at,
    checkedInAt: row.checked_in_at ?? null,
    createdAt: row.created_at,
  };
}

export function mapDbNotification(row: DbNotificationRow): AppNotification {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    url: row.url,
    readAt: row.read_at,
    createdAt: row.created_at,
  };
}

export function mapDbRoleRequest(
  row: DbRoleRequestRow,
  clubById: Map<string, Club>,
  editionById: Map<string, FestEdition>,
  currentProfile: Profile | null,
): RoleRequest {
  const targetId = row.club_id ?? row.edition_id ?? '';
  const fallbackTarget = row.club_id
    ? clubById.get(row.club_id)?.name ?? 'Club'
    : row.edition_id
      ? (() => {
          const ed = editionById.get(row.edition_id);
          return ed ? `${ed.festName} ${ed.year}` : 'Fest';
        })()
      : 'Campus';
  const isSelf = currentProfile && row.user_id === currentProfile.id;
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name ?? (isSelf ? currentProfile.fullName : 'Student'),
    email: row.email ?? (isSelf ? currentProfile.email : ''),
    enrolmentNo: row.enrolment_no ?? (isSelf ? currentProfile.enrolmentNo : null),
    requestedRole: row.requested_role,
    targetId,
    targetName: row.target_name ?? fallbackTarget,
    status: row.status,
    createdAt: row.created_at,
  };
}

export function mapDbReport(row: DbReportRow): ReportItem {
  return {
    id: row.id,
    targetType: row.post_id ? 'post' : 'event',
    targetId: row.post_id ?? row.event_id ?? '',
    targetTitle: row.post_id ? 'Notice' : 'Event',
    reporterName: 'Student',
    reason: row.reason,
    resolved: row.resolved,
    createdAt: row.created_at,
  };
}

export function mapDbAudit(row: DbAuditRow): AuditLogEntry {
  return {
    id: row.id,
    actorName: row.actor_id ? 'Admin' : 'System',
    action: row.action,
    target: row.target ?? '',
    createdAt: row.created_at,
  };
}

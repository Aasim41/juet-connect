import { useRef, useState } from 'react';
import { ArrowLeft, BellRing, CalendarClock, Check, Download, Edit2, ImagePlus, Palette, Pin, Plus, Send, Shield, Trash2, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../../app/useApp';
import { ClubLogo, FestLogo } from '../../components/EntityLogo';
import { NoticeComposer } from '../../components/NoticeComposer';
import type { NoticeDraft } from '../../components/NoticeComposer';
import { QrCheckInScanner } from '../../components/QrCheckInScanner';
import { Badge, Button, Card, PageHeader, StatusBadge } from '../../components/ui/Primitives';
import { downloadCsv } from '../../lib/csv';
import { formatIstTimestamp, parseIstDateTimeLocal } from '../../lib/dates';
import { compressImageToWebp } from '../../lib/image';
import { evaluateFestTheme } from '../../lib/theme';
import type { CustomQuestion, EventKind } from '../../lib/types';

const EMPTY_DRAFT: NoticeDraft = {
  title: '',
  body: '',
  audience: 'public',
  subClub: '',
  imageUrl: null,
  imageName: null,
  attachments: [],
  scheduledFor: '',
};

export function ManageHubPage() {
  const { clubs, editions, managedClubIds, managedEditionIds, isManager, role } = useApp();

  if (!isManager) {
    return (
      <Card className="py-10 text-center">
        <p className="text-lg font-bold">Managers only</p>
        <p className="mt-1 text-base text-slate-600 dark:text-slate-400">
          This area is reserved for assigned club coordinators, fest organisers and admins.
        </p>
        <Link to="/me" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white">
          Go to Me
        </Link>
      </Card>
    );
  }

  const managedClubs = clubs.filter((c) => managedClubIds.includes(c.id));
  const managedEditions = editions.filter((e) => managedEditionIds.includes(e.id));

  return (
    <div className="space-y-6">
      <div className="profile-hero-banner flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 text-white shadow-md">
        <div>
          <p className="type-overline text-[#f5d590]">Campus operations</p>
          <h1 className="type-headline mt-1 text-white">Manage</h1>
          <p className="mt-1 text-xs text-stone-200">
            Notices, polls, attendance, members and payment verification.
          </p>
        </div>
        {role === 'admin' ? (
          <Link
            to="/admin"
            className="glass-chip font-ui inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold text-white hover:bg-white/20"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            Admin panel
          </Link>
        ) : null}
      </div>

      {managedClubs.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Your clubs</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {managedClubs.map((club) => (
              <Link key={club.id} to={`/manage/clubs/${club.id}`} className="block">
                <Card className="hover:border-blue-300 dark:hover:border-blue-800">
                  <div className="flex items-center gap-3">
                    <ClubLogo
                      slug={club.slug}
                      name={club.name}
                      logoText={club.logoText}
                      logoColor={club.logoColor}
                      logoUrl={club.logoUrl}
                      size={60}
                    />
                    <div>
                      <h3 className="text-lg font-bold">{club.name}</h3>
                      {club.parentBody ? (
                        <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">{club.parentBody}</p>
                      ) : null}
                      <p className="text-sm text-slate-500">{club.memberCount} members • Wing-only access</p>
                    </div>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {managedEditions.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Your fest editions</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {managedEditions.map((ed) => {
              const check = evaluateFestTheme(ed.theme);
              return (
                <Link key={ed.id} to={`/manage/editions/${ed.id}`} className="block">
                  <Card className="hover:border-blue-300 dark:hover:border-blue-800">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <FestLogo
                          festSlug={ed.festSlug}
                          festName={ed.festName}
                          logoUrl={ed.logoUrl}
                          bgColor={ed.theme.primary}
                          fgColor={check.primaryText}
                          size={44}
                        />
                        <div>
                          <h3 className="text-lg font-bold">
                            {ed.festName} {ed.year}
                          </h3>
                          <p className="text-sm text-slate-500">{ed.themeName}</p>
                        </div>
                      </div>
                      <Badge tone={ed.status === 'published' ? 'green' : 'neutral'}>{ed.status}</Badge>
                    </div>
                    <p className="mt-2 text-sm text-slate-500">Theme, activities & payments</p>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}

export function ManageClubPage() {
  const { id } = useParams<{ id: string }>();
  const {
    clubs,
    memberships,
    posts,
    readReceipts,
    events,
    eventFeedback,
    registrations,
    createPost,
    publishScheduledPost,
    editPost,
    togglePinPost,
    remindUnread,
    deletePost,
    createEvent,
    decideMember,
    reviewPayment,
    toggleCheckIn,
    cancelEvent,
  } = useApp();

  const club = clubs.find((c) => c.id === id);
  const [tab, setTab] = useState<'post' | 'event' | 'members' | 'registrations'>('post');
  const [noticeDraft, setNoticeDraft] = useState<NoticeDraft>(EMPTY_DRAFT);
  const [renderNow] = useState(() => Date.now());
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  const [evTitle, setEvTitle] = useState('');
  const [evKind, setEvKind] = useState<EventKind>('workshop');
  const [evSubClub, setEvSubClub] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evVenue, setEvVenue] = useState('LT-1');
  const [evStart, setEvStart] = useState('2027-01-20T17:00');
  const [evEnd, setEvEnd] = useState('2027-01-20T19:00');
  const [evCapacity, setEvCapacity] = useState('50');
  const [evFee, setEvFee] = useState(0);
  const [evFeeBasis, setEvFeeBasis] = useState<'person' | 'team'>('person');
  const [evUpi, setEvUpi] = useState('');
  const [evUpiPayee, setEvUpiPayee] = useState('');
  const [evTeamMin, setEvTeamMin] = useState(1);
  const [evTeamMax, setEvTeamMax] = useState(1);
  const [evBannerUrl, setEvBannerUrl] = useState<string | null>(null);
  const [evBannerName, setEvBannerName] = useState<string | null>(null);
  const [evQuestions, setEvQuestions] = useState<Array<{ label: string; type: CustomQuestion['type']; required: boolean; options: string }>>([]);
  const [evNotify, setEvNotify] = useState(true);
  const evBannerInputRef = useRef<HTMLInputElement | null>(null);

  if (!club) {
    return (
      <Card className="py-10 text-center">
        <p className="text-lg font-bold">Club not found</p>
        <Link to="/manage" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white">
          Back to Manage
        </Link>
      </Card>
    );
  }

  const clubPosts = posts.filter((p) => p.clubId === club.id && !p.deletedAt);
  const clubMembers = memberships.filter((m) => m.clubId === club.id);
  const clubEvents = events.filter((e) => e.clubId === club.id);
  const clubRegs = registrations.filter((r) => clubEvents.some((e) => e.id === r.eventId));

  const handleExportCsv = () => {
    downloadCsv(
      `${club.slug}-registrations.csv`,
      ['Event', 'Name', 'Enrolment', 'Branch', 'Year', 'Email', 'Phone', 'Status', 'UTR'],
      clubRegs.map((r) => [
        clubEvents.find((e) => e.id === r.eventId)?.title ?? '',
        r.userName,
        r.enrolmentNo ?? '',
        r.branch ?? '',
        r.year ?? '',
        r.email,
        r.phone ?? '',
        r.status,
        r.utr ?? '',
      ]),
    );
  };

  return (
    <div className="space-y-5">
      <Link to="/manage" className="inline-flex min-h-12 items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Back to Manage
      </Link>
      <div className="flex items-center gap-3.5">
        <ClubLogo
          slug={club.slug}
          name={club.name}
          logoText={club.logoText}
          logoColor={club.logoColor}
          logoUrl={club.logoUrl}
          size={64}
        />
        <PageHeader title={`Manage ${club.name}`} subtitle={`${club.memberCount} approved members`} />
      </div>

      <div role="tablist" className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
        {(
          [
            { id: 'post', label: 'New notice' },
            { id: 'event', label: 'New event' },
            { id: 'members', label: `Members (${clubMembers.length})` },
            { id: 'registrations', label: `Regs (${clubRegs.length})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-9 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-semibold sm:text-sm ${
              tab === item.id
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'post' ? (
        <div className="space-y-4">
          <Card>
            <NoticeComposer
              heading={editingPostId ? 'Edit notice' : 'New wing notice'}
              audienceLabelMembers="Enrolled members only"
              subClubs={club.subClubs}
              draft={noticeDraft}
              onChange={setNoticeDraft}
              submitLabel={editingPostId ? 'Save changes' : 'Publish notice'}
              onCancelEdit={
                editingPostId
                  ? () => {
                      setEditingPostId(null);
                      setNoticeDraft(EMPTY_DRAFT);
                    }
                  : undefined
              }
              onSubmit={(e) => {
                e.preventDefault();
                if (editingPostId) {
                  editPost(
                    editingPostId,
                    noticeDraft.title,
                    noticeDraft.body,
                    noticeDraft.imageUrl,
                    noticeDraft.imageName,
                  );
                  setEditingPostId(null);
                } else {
                    createPost({
                      clubId: club.id,
                      title: noticeDraft.title,
                      body: noticeDraft.body,
                      audience: noticeDraft.audience,
                      subClub: noticeDraft.subClub || null,
                      imageUrl: noticeDraft.imageUrl,
                      imageName: noticeDraft.imageName,
                      attachments: noticeDraft.attachments ?? [],
                      scheduledFor: noticeDraft.scheduledFor
                        ? parseIstDateTimeLocal(noticeDraft.scheduledFor)
                        : null,
                      isPinned: Boolean(noticeDraft.isPinned),
                      poll:
                        noticeDraft.poll &&
                        noticeDraft.poll.question.trim() &&
                        noticeDraft.poll.options.filter((o) => o.trim()).length >= 2
                          ? {
                              question: noticeDraft.poll.question.trim(),
                              options: noticeDraft.poll.options
                                .map((o) => o.trim())
                                .filter(Boolean),
                              votes: {},
                            }
                          : null,
                    });
                }
                setNoticeDraft(EMPTY_DRAFT);
              }}
            />
          </Card>

          <div className="space-y-2.5">
            {clubPosts.map((post) => {
              const approvedCount = clubMembers.filter((m) => m.status === 'approved').length;
              const readCount = readReceipts.filter((r) => r.postId === post.id).length;
              const readPct = approvedCount > 0 ? Math.min(100, Math.round((readCount / approvedCount) * 100)) : 0;
              const isPendingSchedule = Boolean(
                post.scheduledFor &&
                  !post.publishedAt &&
                  new Date(post.scheduledFor).getTime() > renderNow,
              );
              return (
                <Card key={post.id} className="space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-1.5 font-bold">
                        {isPendingSchedule ? (
                          <Badge tone="ochre">
                            <CalendarClock className="h-3 w-3" aria-hidden="true" />
                            Scheduled
                          </Badge>
                        ) : null}
                        {post.isPinned ? <Badge tone="terracotta">Pinned</Badge> : null}
                        <span>{post.title}</span>
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {post.audience === 'members' ? 'Enrolled members only' : 'Everyone'}
                        {post.subClub ? ` • ${post.subClub}` : ''}
                        {post.attachments && post.attachments.length > 0
                          ? ` • ${post.attachments.length} attachment${post.attachments.length === 1 ? '' : 's'}`
                          : post.imageUrl
                            ? ' • Photo attached'
                            : ''}
                        {isPendingSchedule && post.scheduledFor
                          ? ` • Publishes ${formatIstTimestamp(post.scheduledFor)}`
                          : ''}
                        {post.poll ? ' • Poll' : ''}
                        {post.updatedAt ? ' • edited' : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {isPendingSchedule ? (
                        <Button
                          variant="secondary"
                          onClick={() => publishScheduledPost(post.id)}
                          className="min-h-9 px-2.5 text-xs"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          Publish now
                        </Button>
                      ) : null}
                      <Button variant="ghost" onClick={() => togglePinPost(post.id)} className="min-h-9 px-2.5 text-xs">
                        <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                        {post.isPinned ? 'Unpin' : 'Pin'}
                      </Button>
                      <Button
                        variant="ghost"
                        className="min-h-9 px-2.5 text-xs"
                        onClick={() => {
                          setEditingPostId(post.id);
                          setNoticeDraft({
                            title: post.title,
                            body: post.body,
                            audience: post.audience,
                            imageUrl: post.imageUrl ?? null,
                            imageName: post.imageName ?? null,
                            isPinned: post.isPinned,
                            poll: post.poll ?? null,
                          });
                        }}
                      >
                        <Edit2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button variant="ghost" onClick={() => deletePost(post.id)} className="min-h-9 px-2.5 text-xs">
                        <Trash2 className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </div>

                  {/* Read vs Unread bar + Remind unread */}
                  <div className="space-y-1.5 border-t border-slate-200/80 pt-2 dark:border-slate-800/80">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        Read: {readCount}/{approvedCount} ({readPct}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => remindUnread(post.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#f6e1d9] px-2.5 py-1 text-[11px] font-semibold text-[#842f15] hover:opacity-90 dark:bg-[#3d2118] dark:text-[#f2b59d]"
                      >
                        <BellRing className="h-3 w-3" aria-hidden="true" />
                        Remind unread
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const receipts = readReceipts.filter((r) => r.postId === post.id);
                          downloadCsv(
                            `${club.slug}-read-${post.id}.csv`,
                            ['Notice', 'Name', 'Read At (IST)'],
                            receipts.map((r) => [post.title, r.userName, formatIstTimestamp(r.readAt)]),
                          );
                        }}
                        className="font-ui inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        Read CSV
                      </button>
                      {post.poll && post.poll.options.length >= 2 ? (
                        <button
                          type="button"
                          onClick={() => {
                            const poll = post.poll;
                            if (!poll) return;
                            const votes = Object.values(poll.votes);
                            downloadCsv(
                              `${club.slug}-poll-${post.id}.csv`,
                              ['Question', 'Option', 'Votes'],
                              poll.options.map((opt, idx) => [
                                poll.question,
                                opt,
                                String(votes.filter((v) => v === idx).length),
                              ]),
                            );
                          }}
                          className="font-ui inline-flex items-center gap-1 rounded-full bg-[#d9ebe9] px-2.5 py-1 text-[11px] font-semibold text-[#143d3c] hover:opacity-90 dark:bg-[#173332] dark:text-[#b2e0dd]"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          Poll CSV
                        </button>
                      ) : null}
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-[#1b4d3e] transition-all dark:bg-[#52997c]"
                        style={{ width: `${readPct}%` }}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ) : tab === 'event' ? (
        <div className="space-y-4">
          <Card>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const parsedQuestions: CustomQuestion[] = evQuestions
                  .filter((q) => q.label.trim().length > 0)
                  .slice(0, 5)
                  .map((q, idx) => ({
                    id: `q_${idx + 1}_${Date.now()}`,
                    type: q.type,
                    label: q.label.trim(),
                    required: q.required,
                    options:
                      q.type === 'choice'
                        ? q.options
                            .split(',')
                            .map((opt) => opt.trim())
                            .filter(Boolean)
                        : undefined,
                  }));
                const parsedCap = evCapacity.trim() === '' ? null : Math.max(1, Number(evCapacity));
                createEvent({
                  clubId: club.id,
                  editionId: null,
                  title: evTitle,
                  kind: evKind,
                  subClub: evSubClub || null,
                  bannerUrl: evBannerUrl,
                  bannerName: evBannerName,
                  venue: evVenue,
                  startsAt: parseIstDateTimeLocal(evStart),
                  endsAt: parseIstDateTimeLocal(evEnd),
                  regClosesAt: parseIstDateTimeLocal(evStart),
                  capacity: Number.isFinite(parsedCap) ? parsedCap : null,
                  feePaise: Math.max(0, Math.round(evFee * 100)),
                  feeBasis: evFeeBasis,
                  upiId: evFee > 0 ? evUpi.trim() || 'club@upi' : null,
                  upiPayeeName: evFee > 0 ? evUpiPayee.trim() || club.name : null,
                  teamMin: Math.max(1, evTeamMin),
                  teamMax: Math.max(evTeamMin, evTeamMax),
                  questions: parsedQuestions,
                  notifyMembers: evNotify,
                  description: evDesc.trim() || `${club.name} session at ${evVenue}.`,
                });
                setEvTitle('');
                setEvDesc('');
                setEvBannerUrl(null);
                setEvBannerName(null);
                setEvQuestions([]);
                if (evBannerInputRef.current) evBannerInputRef.current.value = '';
              }}
            >
              <h2 className="text-lg font-bold">Create activity / event (IST)</h2>

              <input
                type="text"
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Activity or event title"
                className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />

              <textarea
                rows={3}
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
                placeholder="Details, rules, what to bring…"
                className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
              />

              {/* Banner / poster photo upload */}
              <div className="space-y-2">
                {evBannerUrl ? (
                  <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
                    <img
                      src={evBannerUrl}
                      alt="Activity banner preview"
                      className="max-h-48 w-full object-cover"
                    />
                    <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-white/95 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900/95">
                      <span className="truncate font-medium">{evBannerName ?? 'Banner photo'}</span>
                      <button
                        type="button"
                        aria-label="Remove banner photo"
                        onClick={() => {
                          setEvBannerUrl(null);
                          setEvBannerName(null);
                          if (evBannerInputRef.current) evBannerInputRef.current.value = '';
                        }}
                        className="rounded-lg p-1 text-slate-600 hover:text-rose-700 dark:text-slate-300"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ) : null}
                <input
                  ref={evBannerInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    void compressImageToWebp(file)
                      .then((compressed) => {
                        setEvBannerUrl(compressed.dataUrl);
                        setEvBannerName(compressed.name);
                      })
                      .catch(() => {
                        // Silently leave previous banner intact on invalid file
                      });
                  }}
                />
                <Button
                  variant="secondary"
                  onClick={() => evBannerInputRef.current?.click()}
                  className="min-h-10 px-3 text-xs"
                >
                  <ImagePlus className="h-4 w-4" aria-hidden="true" />
                  {evBannerUrl ? 'Replace banner / photo' : 'Attach banner / photo'}
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={evKind}
                  onChange={(e) => setEvKind(e.target.value as EventKind)}
                  aria-label="Activity type"
                  className="min-h-10 rounded-xl border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="workshop">Workshop</option>
                  <option value="activity">Activity</option>
                  <option value="event">Event</option>
                </select>
                <input
                  type="text"
                  required
                  value={evVenue}
                  onChange={(e) => setEvVenue(e.target.value)}
                  placeholder="Venue"
                  className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                />
              </div>

              {club.subClubs && club.subClubs.length > 0 ? (
                <select
                  value={evSubClub}
                  onChange={(e) => setEvSubClub(e.target.value)}
                  aria-label="Sub-club"
                  className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="">Whole wing ({club.name})</option>
                  {club.subClubs.map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              ) : null}

              <div className="grid gap-2.5 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Starts (IST)</span>
                  <input
                    type="datetime-local"
                    value={evStart}
                    onChange={(e) => setEvStart(e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Ends (IST)</span>
                  <input
                    type="datetime-local"
                    value={evEnd}
                    onChange={(e) => setEvEnd(e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Seats (blank=open)</span>
                  <input
                    type="number"
                    min={1}
                    value={evCapacity}
                    onChange={(e) => setEvCapacity(e.target.value)}
                    placeholder="Open"
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Team min</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={evTeamMin}
                    onChange={(e) => setEvTeamMin(Number(e.target.value))}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Team max</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={evTeamMax}
                    onChange={(e) => setEvTeamMax(Number(e.target.value))}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Fee in Rs. (0 = free)</span>
                  <input
                    type="number"
                    min={0}
                    value={evFee}
                    onChange={(e) => setEvFee(Number(e.target.value))}
                    className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </label>
                {evFee > 0 ? (
                  <label className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <span>Fee basis</span>
                    <select
                      value={evFeeBasis}
                      onChange={(e) => setEvFeeBasis(e.target.value as 'person' | 'team')}
                      className="min-h-10 w-full rounded-xl border border-slate-300 bg-white px-2.5 text-sm font-normal text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value="person">Per person</option>
                      <option value="team">Per team</option>
                    </select>
                  </label>
                ) : null}
              </div>

              {evFee > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={evUpi}
                    onChange={(e) => setEvUpi(e.target.value)}
                    placeholder="UPI ID (e.g. wing@upi)"
                    className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                  <input
                    type="text"
                    value={evUpiPayee}
                    onChange={(e) => setEvUpiPayee(e.target.value)}
                    placeholder="Payee name (optional)"
                    className="min-h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                </div>
              ) : null}

              {/* Custom registration form questions */}
              <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Registration questions ({evQuestions.length}/5)
                  </p>
                  {evQuestions.length < 5 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setEvQuestions((prev) => [
                          ...prev,
                          { label: '', type: 'text', required: true, options: '' },
                        ])
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add question
                    </button>
                  ) : null}
                </div>
                {evQuestions.map((q, idx) => (
                  <div key={idx} className="space-y-1.5 rounded-lg bg-slate-50 p-2 dark:bg-slate-900/60">
                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={q.label}
                        onChange={(e) =>
                          setEvQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item)),
                          )
                        }
                        placeholder="Question text"
                        className="min-h-9 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        aria-label="Remove question"
                        onClick={() => setEvQuestions((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg px-2 text-slate-500 hover:text-rose-700"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={q.type}
                        onChange={(e) =>
                          setEvQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, type: e.target.value as CustomQuestion['type'] } : item,
                            ),
                          )
                        }
                        className="min-h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="text">Short text</option>
                        <option value="choice">Choice list</option>
                        <option value="checkbox">Checkbox</option>
                      </select>
                      <label className="flex items-center gap-1 text-xs">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) =>
                            setEvQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, required: e.target.checked } : item)),
                            )
                          }
                        />
                        Required
                      </label>
                    </div>
                    {q.type === 'choice' ? (
                      <input
                        type="text"
                        value={q.options}
                        onChange={(e) =>
                          setEvQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, options: e.target.value } : item)),
                          )
                        }
                        placeholder="Options separated by commas"
                        className="min-h-8 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                      />
                    ) : null}
                  </div>
                ))}
              </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Public activity — visible to everyone on campus (free or paid). Use Notices for members-only updates.
                  </p>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={evNotify}
                      onChange={(e) => setEvNotify(e.target.checked)}
                      className="h-4 w-4"
                    />
                    Send notification alert
                  </label>
                </div>

                <Button type="submit" className="w-full">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Publish activity
                </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {clubEvents.map((ev) => (
              <Card key={ev.id} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold">{ev.title}</p>
                  <p className="text-xs text-slate-500">
                    Public
                    {ev.subClub ? ` • ${ev.subClub}` : ''}
                    {ev.bannerUrl ? ' • Banner' : ''}
                    {ev.questions.length > 0 ? ` • ${ev.questions.length} Qs` : ''}
                    {' • '}
                    {ev.registeredCount} registered • {ev.status}
                  </p>
                </div>
                {ev.status === 'published' ? (
                  <Button
                    variant="secondary"
                    onClick={() => cancelEvent(ev.id, 'Rescheduled — new date will be announced.')}
                  >
                    Cancel event
                  </Button>
                ) : null}
              </Card>
            ))}
          </div>
        </div>
      ) : tab === 'members' ? (
        <div className="space-y-2.5">
          {clubMembers.map((m) => (
            <Card key={m.userId} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold">
                  {m.userName} {m.role === 'coordinator' ? <Badge tone="blue">Coordinator</Badge> : null}
                </p>
                <p className="text-sm text-slate-500">
                  {m.enrolmentNo ?? 'Guest'} • {m.branch} • Year {m.year}
                </p>
              </div>
              {m.status === 'pending' ? (
                <div className="flex gap-2">
                  <Button onClick={() => decideMember(club.id, m.userId, true)}>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    Approve
                  </Button>
                  <Button variant="secondary" onClick={() => decideMember(club.id, m.userId, false)}>
                    <X className="h-4 w-4" aria-hidden="true" />
                    Decline
                  </Button>
                </div>
              ) : (
                <Badge tone="green">Approved</Badge>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <QrCheckInScanner
            registrations={clubRegs.filter((r) => r.status === 'confirmed')}
            onCheckIn={toggleCheckIn}
          />
          <div className="flex justify-end">
            <Button variant="secondary" onClick={handleExportCsv}>
              <Download className="h-4 w-4" aria-hidden="true" />
              Export CSV
            </Button>
          </div>
          {clubRegs.map((r) => (
            <Card key={r.id} className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold">{r.userName}</p>
                  <p className="text-sm text-slate-500">
                    {clubEvents.find((e) => e.id === r.eventId)?.title} • {r.enrolmentNo}
                    {r.utr ? ` • UTR ${r.utr}` : ''}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
              {r.status === 'confirmed' ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    {r.checkedInAt ? 'Attended' : 'Not checked in yet'}
                  </span>
                  <Button
                    variant={r.checkedInAt ? 'secondary' : 'primary'}
                    onClick={() => toggleCheckIn(r.id)}
                    className="min-h-9 px-3 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {r.checkedInAt ? 'Undo check-in' : 'Check in'}
                  </Button>
                </div>
              ) : null}
              {r.status === 'under_review' ? (
                <div className="flex gap-2">
                  <Button onClick={() => reviewPayment(r.id, true, '')}>Approve payment</Button>
                  <Button
                    variant="secondary"
                    onClick={() => reviewPayment(r.id, false, 'UTR not found on bank statement.')}
                  >
                    Reject
                  </Button>
                </div>
              ) : null}
            </Card>
          ))}
          {(() => {
            const clubEventIds = new Set(clubEvents.map((e) => e.id));
            const fbRows = eventFeedback.filter((f) => clubEventIds.has(f.eventId));
            if (fbRows.length === 0) return null;
            const avg = (fbRows.reduce((s, f) => s + f.rating, 0) / fbRows.length).toFixed(1);
            return (
              <Card className="space-y-2.5 border-[#c2841f]/35 bg-[#f5e8cc]/30 dark:border-[#e2b04b]/35 dark:bg-[#3b2c12]/30">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-bold text-[#6d4506] dark:text-[#f2cf84]">
                    Event feedback &amp; ratings
                  </p>
                  <Badge tone="ochre">
                    {avg}/5 ({fbRows.length})
                  </Badge>
                </div>
                <ul className="space-y-1.5 text-xs">
                  {fbRows.slice(0, 8).map((fb) => (
                    <li
                      key={fb.id}
                      className="rounded-lg bg-white/80 px-2.5 py-2 dark:bg-slate-900/80"
                    >
                      <p className="flex items-center justify-between font-bold">
                        <span>{fb.userName}</span>
                        <span className="font-mono-tech text-[#b07414] dark:text-[#e2b04b]">
                          {fb.rating}/5
                        </span>
                      </p>
                      {fb.comment ? (
                        <p className="mt-0.5 text-slate-600 dark:text-slate-300">{fb.comment}</p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </Card>
            );
          })()}
        </div>
      )}
    </div>
  );
}

export function ManageEditionPage() {
  const { id } = useParams<{ id: string }>();
  const {
    editions,
    updateEditionTheme,
    updateEditionStatus,
    events,
    registrations,
    reviewPayment,
  } = useApp();
  const edition = editions.find((ed) => ed.id === id);

  const [themeName, setThemeName] = useState(edition?.themeName ?? '');
  const [tagline, setTagline] = useState(edition?.tagline ?? '');
  const [primary, setPrimary] = useState(edition?.theme.primary ?? '#1b4d3e');
  const [accent, setAccent] = useState(edition?.theme.accent ?? '#d99b26');

  if (!edition) {
    return (
      <Card className="py-10 text-center">
        <p className="text-lg font-bold">Fest edition not found</p>
        <Link to="/manage" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white">
          Back to Manage
        </Link>
      </Card>
    );
  }

  const check = evaluateFestTheme({ primary, accent });
  const editionEvents = events.filter((e) => e.editionId === edition.id);
  const pendingPayments = registrations.filter(
    (r) => r.status === 'under_review' && editionEvents.some((e) => e.id === r.eventId),
  );

  return (
    <div className="space-y-5">
      <Link to="/manage" className="inline-flex min-h-12 items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Back to Manage
      </Link>
      <div className="flex items-center gap-3.5">
        <FestLogo
          festSlug={edition.festSlug}
          festName={edition.festName}
          logoUrl={edition.logoUrl}
          bgColor={edition.theme.primary}
          fgColor={check.primaryText}
          size={52}
        />
        <PageHeader title={`Manage ${edition.festName} ${edition.year}`} subtitle="Theme & payment verification." />
      </div>

      {/* Live theme preview */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
          <h2 className="text-lg font-bold">Theme editor & live preview</h2>
        </div>

        <div
          className="rounded-2xl p-5"
          style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(primary) ? primary : '#1b4d3e', color: check.primaryText }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <span
                className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase"
                style={{ backgroundColor: /^#[0-9a-fA-F]{6}$/.test(accent) ? accent : '#d99b26', color: check.accentText }}
              >
                {themeName || 'Theme Name'}
              </span>
              <p className="mt-2 text-2xl font-extrabold">
                {edition.festName} {edition.year}
              </p>
              <p className="mt-1 text-base opacity-95">{tagline}</p>
            </div>
            <FestLogo
              festSlug={edition.festSlug}
              festName={edition.festName}
              logoUrl={edition.logoUrl}
              bgColor={/^#[0-9a-fA-F]{6}$/.test(accent) ? accent : '#d99b26'}
              fgColor={check.accentText}
              size={52}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Theme name</span>
            <input
              type="text"
              value={themeName}
              onChange={(e) => setThemeName(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Tagline</span>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base dark:border-slate-700 dark:bg-slate-900"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Primary colour ({check.primaryContrast.toFixed(1)}:1)</span>
            <input
              type="color"
              value={primary}
              onChange={(e) => setPrimary(e.target.value)}
              className="h-12 w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-sm font-semibold">Accent colour ({check.accentContrast.toFixed(1)}:1)</span>
            <input
              type="color"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              className="h-12 w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1"
            />
          </label>
        </div>

        {!check.valid ? (
          <p className="text-sm font-medium text-rose-700 dark:text-rose-400">{check.errors.join(' ')}</p>
        ) : (
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-400">
            Contrast check passed (WCAG AA).
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            disabled={!check.valid}
            onClick={() => updateEditionTheme(edition.id, themeName, tagline, { primary, accent })}
          >
            Save theme
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              updateEditionStatus(edition.id, edition.status === 'archived' ? 'published' : 'archived')
            }
          >
            {edition.status === 'archived' ? 'Unarchive edition' : 'Archive edition'}
          </Button>
        </div>
      </Card>

      <Card>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Notices are posted inside individual clubs and wings. Manage fest themes, status and payment approvals here.
        </p>
      </Card>

      {/* Pending payment reviews */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">Payments under review ({pendingPayments.length})</h2>
        {pendingPayments.length === 0 ? (
          <Card>
            <p className="text-base text-slate-600 dark:text-slate-400">No pending payments.</p>
          </Card>
        ) : (
          pendingPayments.map((r) => (
            <Card key={r.id} className="space-y-3">
              <div>
                <p className="font-bold">{r.userName}</p>
                <p className="text-sm text-slate-500">
                  {editionEvents.find((e) => e.id === r.eventId)?.title} • UTR {r.utr}
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => reviewPayment(r.id, true, '')}>Confirm payment</Button>
                <Button
                  variant="secondary"
                  onClick={() => reviewPayment(r.id, false, 'Amount mismatch or UTR not received.')}
                >
                  Reject
                </Button>
              </div>
            </Card>
          ))
        )}
      </section>
    </div>
  );
}

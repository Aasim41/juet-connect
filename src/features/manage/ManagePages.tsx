import { useRef, useState } from 'react';
import { ArrowLeft, Check, Download, Edit2, ImagePlus, Lock, Palette, Plus, Shield, Trash2, X } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../../app/store';
import { ClubLogo, FestLogo } from '../../components/EntityLogo';
import { NoticeComposer } from '../../components/NoticeComposer';
import type { NoticeDraft } from '../../components/NoticeComposer';
import { Badge, Button, Card, PageHeader, StatusBadge } from '../../components/ui/Primitives';
import { downloadCsv } from '../../lib/csv';
import { parseIstDateTimeLocal } from '../../lib/dates';
import { evaluateFestTheme } from '../../lib/theme';
import type { CustomQuestion, EventKind } from '../../lib/types';

const EMPTY_DRAFT: NoticeDraft = {
  title: '',
  body: '',
  audience: 'public',
  subClub: '',
  imageUrl: null,
  imageName: null,
};

export function ManageHubPage() {
  const { clubs, editions, managedClubIds, managedEditionIds, isManager, role } = useApp();

  if (!isManager) {
    return (
      <Card className="py-10 text-center">
        <p className="text-lg font-bold">Managers only</p>
        <p className="mt-1 text-base text-slate-600 dark:text-slate-400">
          Switch to Coordinator, Organiser or Admin in Me → Phase 1 preview controls to view this screen.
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
      <PageHeader
        title="Manage"
        subtitle="Post notices with images, review members and verify payments."
        action={
          role === 'admin' ? (
            <Link
              to="/admin"
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-semibold dark:border-slate-700 dark:bg-slate-900"
            >
              <Shield className="h-5 w-5" aria-hidden="true" />
              Admin panel
            </Link>
          ) : null
        }
      />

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
                    <p className="mt-2 text-sm text-slate-500">Theme, notices, activities & payments</p>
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
    events,
    registrations,
    createPost,
    editPost,
    deletePost,
    createEvent,
    decideMember,
    reviewPayment,
    cancelEvent,
  } = useApp();

  const club = clubs.find((c) => c.id === id);
  const [tab, setTab] = useState<'post' | 'event' | 'members' | 'registrations'>('post');
  const [noticeDraft, setNoticeDraft] = useState<NoticeDraft>(EMPTY_DRAFT);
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
  const [evMembersOnly, setEvMembersOnly] = useState(false);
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
                    editionId: null,
                    title: noticeDraft.title,
                    body: noticeDraft.body,
                    audience: noticeDraft.audience,
                    subClub: noticeDraft.subClub || null,
                    imageUrl: noticeDraft.imageUrl,
                    imageName: noticeDraft.imageName,
                  });
                }
                setNoticeDraft(EMPTY_DRAFT);
              }}
            />
          </Card>

          <div className="space-y-2.5">
            {clubPosts.map((post) => (
              <Card key={post.id} className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{post.title}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {post.audience === 'members' ? 'Enrolled members only' : 'Everyone'}
                    {post.subClub ? ` • ${post.subClub}` : ''}
                    {post.imageUrl ? ' • Photo attached' : ''}
                    {post.updatedAt ? ' • edited' : ''}
                  </p>
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditingPostId(post.id);
                      setNoticeDraft({
                        title: post.title,
                        body: post.body,
                        audience: post.audience,
                        imageUrl: post.imageUrl ?? null,
                        imageName: post.imageName ?? null,
                      });
                    }}
                  >
                    <Edit2 className="h-4 w-4" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button variant="ghost" onClick={() => deletePost(post.id)}>
                    <Trash2 className="h-4 w-4 text-rose-700" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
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
                  membersOnly: evMembersOnly,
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
                    if (!file || !file.type.startsWith('image/')) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      if (typeof reader.result === 'string') {
                        setEvBannerUrl(reader.result);
                        setEvBannerName(file.name);
                      }
                    };
                    reader.readAsDataURL(file);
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

              {/* Visibility & Notification scope */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={evMembersOnly}
                    onChange={(e) => setEvMembersOnly(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <Lock className="h-3.5 w-3.5 text-slate-600 dark:text-slate-400" aria-hidden="true" />
                  Internal (enrolled members only)
                </label>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {evMembersOnly
                    ? 'Hidden from non-members — only enrolled students of this wing see it and receive alerts.'
                    : 'Public activity — visible to everyone on campus (free or paid).'}
                </p>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={evNotify}
                    onChange={(e) => setEvNotify(e.target.checked)}
                    className="h-4 w-4"
                  />
                  {evMembersOnly ? 'Notify enrolled members only' : 'Send notification alert'}
                </label>
              </div>

              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {evMembersOnly ? 'Publish internal activity' : 'Publish public activity'}
              </Button>
            </form>
          </Card>

          <div className="space-y-2.5">
            {clubEvents.map((ev) => (
              <Card key={ev.id} className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold">{ev.title}</p>
                  <p className="text-xs text-slate-500">
                    {ev.membersOnly ? 'Internal (members only)' : 'Public'}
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
        </div>
      )}
    </div>
  );
}

export function ManageEditionPage() {
  const { id } = useParams<{ id: string }>();
  const {
    editions,
    posts,
    createPost,
    editPost,
    deletePost,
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
  const [noticeDraft, setNoticeDraft] = useState<NoticeDraft>(EMPTY_DRAFT);
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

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
  const editionPosts = posts.filter((p) => p.editionId === edition.id && !p.deletedAt);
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
        <PageHeader title={`Manage ${edition.festName} ${edition.year}`} subtitle="Theme, notices with images & payments." />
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

      {/* Fest notices composer (supports image attachments!) */}
      <Card className="space-y-4">
        <NoticeComposer
          heading={editingPostId ? 'Edit fest notice' : 'New fest notice'}
          audienceLabelMembers="Registrants only"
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
                clubId: null,
                editionId: edition.id,
                title: noticeDraft.title,
                body: noticeDraft.body,
                audience: noticeDraft.audience,
                imageUrl: noticeDraft.imageUrl,
                imageName: noticeDraft.imageName,
              });
            }
            setNoticeDraft(EMPTY_DRAFT);
          }}
        />
      </Card>

      {editionPosts.length > 0 ? (
        <div className="space-y-2.5">
          {editionPosts.map((post) => (
            <Card key={post.id} className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{post.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {post.audience === 'members' ? 'Registrants only' : 'Everyone'}
                  {post.imageUrl ? ' • Image attached' : ''}
                  {post.updatedAt ? ' • edited' : ''}
                </p>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  onClick={() => {
                    setEditingPostId(post.id);
                    setNoticeDraft({
                      title: post.title,
                      body: post.body,
                      audience: post.audience,
                      imageUrl: post.imageUrl ?? null,
                      imageName: post.imageName ?? null,
                    });
                  }}
                >
                  <Edit2 className="h-4 w-4" aria-hidden="true" />
                  Edit
                </Button>
                <Button variant="ghost" onClick={() => deletePost(post.id)}>
                  <Trash2 className="h-4 w-4 text-rose-700" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      ) : null}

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

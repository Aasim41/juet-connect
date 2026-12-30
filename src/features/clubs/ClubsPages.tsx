import { useRef, useState } from 'react';
import { ArrowLeft, Bell, BellOff, ExternalLink, Search, Share2, Users, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../app/useApp';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { ClubLogo } from '../../components/EntityLogo';
import { EventCard } from '../../components/EventCard';
import { ImageLightbox } from '../../components/ImageLightbox';
import { PostCard } from '../../components/PostCard';
import { Badge, Button, Card, ListStateGuard, PageHeader } from '../../components/ui/Primitives';
import { usePageEntrance, useTabContentMotion } from '../../lib/animations';
import { getCategoryAccent, getUmbrellaAccent } from '../../lib/categoryColors';

const UMBRELLA_ORDER = [
  'JUET Youth Club (JYC)',
  'CSI Student Branch',
  'Tech Societies & Chapters',
  'Departmental Forums',
  'Innovation & Entrepreneurship',
];

const UMBRELLA_NOTES: Record<string, string> = {
  'JUET Youth Club (JYC)': 'Est. 2004 • Drives D’Equinox, Freshers & campus life',
  'CSI Student Branch': 'Branch code 0072 • Est. 2006',
  'Tech Societies & Chapters': 'Independent coding, electronics, robotics & open-source chapters',
  'Departmental Forums': 'Academic branch forums for ME, CE & Chemical Engineering',
  'Innovation & Entrepreneurship': 'Startup culture, design thinking & MoE Innovation Cell',
};

export function ClubsPage() {
  const { clubs, posts, readReceipts, memberships, managedClubIds, currentUser, role } = useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  usePageEntrance(rootRef, []);

  const myClubIds = new Set(
    currentUser
      ? memberships.filter((m) => m.userId === currentUser.id && m.status === 'approved').map((m) => m.clubId)
      : [],
  );
  const myReadIds = new Set(
    currentUser ? readReceipts.filter((r) => r.userId === currentUser.id).map((r) => r.postId) : [],
  );
  const unreadByClub = new Map<string, number>();
  if (currentUser) {
    for (const p of posts) {
      if (!p.clubId || p.deletedAt || myReadIds.has(p.id)) continue;
      if (p.audience === 'members' && role !== 'admin' && !managedClubIds.includes(p.clubId) && !myClubIds.has(p.clubId)) {
        continue;
      }
      unreadByClub.set(p.clubId, (unreadByClub.get(p.clubId) ?? 0) + 1);
    }
  }

  const categories = ['All', 'Tech', 'Cultural', 'Literary', 'Media', 'Sports', 'Entrepreneurship'];
  const filtered = clubs.filter((club) => {
    if (!club.isActive) return false;
    if (category !== 'All' && club.category !== category) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      club.name.toLowerCase().includes(q) ||
      club.summary.toLowerCase().includes(q) ||
      (club.parentBody ?? '').toLowerCase().includes(q) ||
      (club.subClubs ?? []).some((sub) => sub.toLowerCase().includes(q))
    );
  });

  const groupKeys = Array.from(
    new Set(filtered.map((club) => club.parentBody || 'Campus Clubs')),
  ).sort((a, b) => {
    const ai = UMBRELLA_ORDER.indexOf(a);
    const bi = UMBRELLA_ORDER.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  return (
    <div ref={rootRef} className="space-y-6">
      <div data-anim="header">
        <PageHeader
          overline="Directory"
          title="Clubs"
          subtitle="Find your group and stop missing announcements."
        />
      </div>

      {/* Sticky search & category bar */}
      <div className="sticky top-16 z-20 -mx-4 space-y-2.5 bg-[#f7f3ea]/90 px-4 py-2 backdrop-blur-md dark:bg-[#14110f]/90">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clubs…"
            aria-label="Search clubs"
            className="glass-surface min-h-10 w-full rounded-xl border pl-9 pr-9 text-sm"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
          {categories.map((cat) => {
            const catAccent = getCategoryAccent(cat);
            const isActive = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`font-ui min-h-8 shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold transition-all ${
                  isActive
                    ? cat === 'All'
                      ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white dark:border-[#52997c] dark:bg-[#3f8468]'
                      : catAccent.solidPillClass
                    : 'glass-surface border text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      <ListStateGuard
        state="ready"
        isEmpty={filtered.length === 0}
        emptyTitle="No matching clubs"
        emptyBody="Try clearing your search or choosing All."
      >
        <div className="space-y-6">
          {groupKeys.map((group) => {
            const groupClubs = filtered.filter((club) => (club.parentBody || 'Campus Clubs') === group);
            const note = UMBRELLA_NOTES[group];
            const groupAccent = getUmbrellaAccent(group);
            return (
              <section key={group} className="space-y-3">
                <div className="flex flex-col gap-1 border-b border-slate-200/80 pb-2 dark:border-slate-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`h-3.5 w-1 rounded-full ${groupAccent.stripClass}`} aria-hidden="true" />
                      <h2 className="type-overline text-slate-700 dark:text-slate-200">
                        {group}
                      </h2>
                    </div>
                    <span className={`font-mono-tech rounded-full px-2 py-0.5 text-[11px] font-semibold ${groupAccent.badgeClass}`}>
                      {groupClubs.length}
                    </span>
                  </div>
                  {note ? (
                    <p className="type-caption pl-3 text-slate-500 dark:text-slate-400">{note}</p>
                  ) : null}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {groupClubs.map((club) => {
                    const catAccent = getCategoryAccent(club.category);
                    const clubUnread = unreadByClub.get(club.id) ?? 0;
                    return (
                    <Link key={club.id} to={`/clubs/${club.slug}`} className="block">
                      <Card className="relative h-full overflow-hidden rounded-2xl p-3 pl-4 transition-all hover:-translate-y-0.5">
                        <span
                          className={`absolute inset-y-0 left-0 w-1.5 ${groupAccent.stripClass}`}
                          aria-hidden="true"
                        />
                        <div className="flex items-start gap-3">
                          <span className="relative shrink-0">
                            <ClubLogo
                              slug={club.slug}
                              name={club.name}
                              logoText={club.logoText}
                              logoColor={club.logoColor}
                              logoUrl={club.logoUrl}
                              size={56}
                            />
                            {clubUnread > 0 ? (
                              <span
                                aria-label={`${clubUnread} unread`}
                                className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#f7f3ea] bg-[#b84a27] px-1 text-[10px] font-bold text-white dark:border-[#1e1c19]"
                              >
                                {clubUnread}
                              </span>
                            ) : null}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-base font-bold leading-tight">{club.name}</h3>
                              <Badge tone={catAccent.tone}>{club.category}</Badge>
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                              {club.summary}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1">
                                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                {club.memberCount} members • {club.joinPolicy === 'open' ? 'Open' : 'Approval'}
                              </span>
                              {club.instagramHandle ? (
                                <span className="font-mono-tech text-[11px] font-semibold text-[#7a2238] dark:text-[#e18da2]">
                                  {club.instagramHandle}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </Card>
                    </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </ListStateGuard>
    </div>
  );
}

export function ClubDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    clubs,
    editions,
    memberships,
    managedClubIds,
    posts,
    events,
    currentUser,
    role,
    joinClub,
    leaveClub,
    toggleMuteClub,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<'about' | 'posts' | 'activities'>('about');
  const [subWingFilter, setSubWingFilter] = useState<string>('All');
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);
  const [logoLightboxOpen, setLogoLightboxOpen] = useState(false);
  const [nowMs] = useState(() => Date.now());
  const detailRef = useRef<HTMLDivElement | null>(null);
  const tabPanelRef = useRef<HTMLDivElement | null>(null);
  usePageEntrance(detailRef, [slug]);
  useTabContentMotion(tabPanelRef, tab);

  const club = clubs.find((item) => item.slug === slug);
  if (!club) {
    return (
      <Card className="py-10 text-center">
        <p className="text-lg font-bold">Club not found</p>
        <Link to="/clubs" className="mt-4 inline-flex min-h-12 items-center rounded-xl bg-blue-700 px-4 font-semibold text-white">
          Browse clubs
        </Link>
      </Card>
    );
  }

  const membership = currentUser
    ? memberships.find((m) => m.clubId === club.id && m.userId === currentUser.id)
    : undefined;
  const isApproved = membership?.status === 'approved';
  const canViewInternal = isApproved || role === 'admin' || managedClubIds.includes(club.id);
  const clubPosts = posts
    .filter((p) => {
      if (p.clubId !== club.id) return false;
      if (p.deletedAt && role !== 'admin') return false;
      if (p.audience === 'members' && !canViewInternal) return false;
      if (
        p.scheduledFor &&
        !p.publishedAt &&
        new Date(p.scheduledFor).getTime() > nowMs &&
        role !== 'admin' &&
        !managedClubIds.includes(club.id)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) || b.createdAt.localeCompare(a.createdAt));
  const archivedEditionIds = new Set(
    editions.filter((ed) => ed.status === 'archived').map((ed) => ed.id),
  );
  // Show ONLY upcoming public activities inside club pages (past events stay in Archive)
  const clubEvents = events.filter(
    (e) =>
      e.clubId === club.id &&
      e.status !== 'draft' &&
      (!e.editionId || !archivedEditionIds.has(e.editionId)) &&
      new Date(e.endsAt).getTime() >= nowMs,
  );
  const totalActivities = clubEvents.length;

  const handleJoin = () => {
    if (!currentUser) {
      navigate(`/onboarding?next=${encodeURIComponent(`/clubs/${club.slug}`)}`);
      return;
    }
    joinClub(club.id);
  };

  return (
    <div ref={detailRef} className="space-y-5">
      <Link
        to="/clubs"
        className="inline-flex min-h-12 items-center gap-1.5 text-base font-semibold text-slate-700 dark:text-slate-300"
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        Back to clubs
      </Link>

      <Card className="space-y-4">
        <div className="flex items-start gap-3.5">
          {club.logoUrl ? (
            <button
              type="button"
              onClick={() => setLogoLightboxOpen(true)}
              aria-label={`View ${club.name} logo full size`}
              className="shrink-0 cursor-zoom-in rounded-2xl transition-transform hover:scale-105"
            >
              <ClubLogo
                slug={club.slug}
                name={club.name}
                logoText={club.logoText}
                logoColor={club.logoColor}
                logoUrl={club.logoUrl}
                size={84}
              />
            </button>
          ) : (
            <ClubLogo
              slug={club.slug}
              name={club.name}
              logoText={club.logoText}
              logoColor={club.logoColor}
              logoUrl={club.logoUrl}
              size={84}
            />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-bold">{club.name}</h1>
            {club.parentBody ? (
              <p className="mt-0.5 text-xs font-semibold text-blue-800 dark:text-blue-300">
                {club.parentBody}
              </p>
            ) : null}
            <p className="mt-1 text-base text-slate-600 dark:text-slate-400">{club.summary}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <Badge tone="neutral">{club.category}</Badge>
              <span>{club.memberCount} members</span>
              <span>• {club.joinPolicy === 'open' ? 'Open' : 'Approval required'}</span>
            </div>
          </div>
        </div>

        {club.logoUrl && logoLightboxOpen ? (
          <ImageLightbox
            src={club.logoUrl}
            alt={`${club.name} logo`}
            onClose={() => setLogoLightboxOpen(false)}
          />
        ) : null}

        {/* Primary actions */}
        <div className="flex flex-wrap items-center gap-2">
          {!membership ? (
            <Button onClick={handleJoin}>
              {club.joinPolicy === 'open' ? 'Join' : 'Request to join'}
            </Button>
          ) : membership.status === 'pending' ? (
            <>
              <Badge tone="amber">Request pending</Badge>
              <Button variant="secondary" onClick={() => leaveClub(club.id)}>
                Cancel request
              </Button>
            </>
          ) : (
            <>
              <Button variant="secondary" onClick={() => setConfirmLeaveOpen(true)}>
                Leave club
              </Button>
              <Button variant="ghost" onClick={() => toggleMuteClub(club.id)}>
                {membership.muted ? (
                  <>
                    <BellOff className="h-5 w-5" aria-hidden="true" />
                    Muted
                  </>
                ) : (
                  <>
                    <Bell className="h-5 w-5" aria-hidden="true" />
                    Mute alerts
                  </>
                )}
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            onClick={() => {
              const url = `${window.location.origin}/clubs/${club.slug}`;
              if (navigator.share) {
                void navigator.share({ title: club.name, text: club.summary, url }).catch(() => {});
              } else if (navigator.clipboard) {
                void navigator.clipboard.writeText(url).then(() => showToast('Club link copied.'));
              }
            }}
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </Button>
          {club.instagramUrl ? (
            <a
              href={club.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-ui inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-[#7a2238]/30 bg-[#f1dce2] px-3 text-xs font-semibold text-[#5e1528] hover:opacity-90 dark:border-[#c9617a]/40 dark:bg-[#3b1923] dark:text-[#ebb2c0]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              {club.instagramHandle ?? 'Instagram'}
            </a>
          ) : null}
        </div>
      </Card>

      {/* Tabs */}
      <div role="tablist" aria-label="Club sections" className="grid grid-cols-3 gap-1.5">
        {(
          [
            { id: 'about', label: 'About' },
            { id: 'posts', label: `Posts (${clubPosts.length})` },
            { id: 'activities', label: `Activities (${totalActivities})` },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`min-h-9 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition-colors sm:min-h-10 sm:text-sm ${
              tab === item.id
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div ref={tabPanelRef}>
      {tab === 'about' ? (
        <div className="space-y-3">
          <Card>
            <h2 className="text-lg font-bold">About {club.name}</h2>
            <p className="mt-2 text-base text-slate-700 dark:text-slate-300">{club.about}</p>
            <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Wing coordinator
              </p>
              {(() => {
                const coords = memberships.filter(
                  (m) => m.clubId === club.id && m.role === 'coordinator' && m.status === 'approved',
                );
                if (coords.length === 0) {
                  return (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Not assigned yet (admins can assign a dedicated coordinator in Admin panel).
                    </p>
                  );
                }
                return (
                  <div className="flex flex-wrap gap-1.5">
                    {coords.map((coord) => (
                      <Badge key={coord.userId} tone="green">
                        {coord.userName}
                      </Badge>
                    ))}
                  </div>
                );
              })()}
            </div>
            {club.subClubs && club.subClubs.length > 0 ? (
              <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Internal sub-clubs
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {club.subClubs.map((sub) => (
                    <Badge key={sub} tone="neutral">
                      {sub}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
            {club.highlights && club.highlights.length > 0 ? (
              <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Highlights & recurring series
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {club.highlights.map((item) => (
                    <Badge key={item} tone="neutral">
                      {item}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
            {club.instagramUrl ? (
              <div className="mt-3 border-t border-slate-200 pt-3 dark:border-slate-800">
                <a
                  href={club.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:border-blue-400 hover:text-blue-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:text-blue-300"
                >
                  <span>Instagram ({club.instagramHandle ?? 'Official'})</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            ) : null}
          </Card>

          {club.parentBody ? (() => {
            const siblings = clubs.filter(
              (other) => other.isActive && other.id !== club.id && other.parentBody === club.parentBody,
            );
            if (siblings.length === 0) return null;
            return (
              <Card className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  More in {club.parentBody}
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {siblings.map((sibling) => (
                    <Link
                      key={sibling.id}
                      to={`/clubs/${sibling.slug}`}
                      className="inline-flex min-h-8 items-center rounded-full border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-400 hover:text-blue-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-blue-700 dark:hover:text-blue-300"
                    >
                      {sibling.name}
                    </Link>
                  ))}
                </div>
              </Card>
            );
          })() : null}
        </div>
      ) : tab === 'posts' ? (
        <div className="space-y-3">
          {club.subClubs && club.subClubs.length > 0 ? (
            <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
              {['All', ...club.subClubs].map((wing) => (
                <button
                  key={wing}
                  type="button"
                  onClick={() => setSubWingFilter(wing)}
                  className={`font-ui min-h-8 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors ${
                    subWingFilter === wing
                      ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white dark:border-[#52997c] dark:bg-[#3f8468]'
                      : 'glass-surface border text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {wing}
                </button>
              ))}
            </div>
          ) : null}
          {(() => {
            const shownPosts =
              subWingFilter === 'All'
                ? clubPosts
                : clubPosts.filter((p) => (p.subClub ?? '').toLowerCase() === subWingFilter.toLowerCase());
            return shownPosts.length > 0 ? (
              <div className="space-y-3">
                {shownPosts.map((post) => (
                  <PostCard key={post.id} post={post} />
                ))}
              </div>
            ) : (
              <Card>
                <p className="text-base text-slate-600 dark:text-slate-400">
                  {subWingFilter === 'All' ? 'No notices yet.' : `No notices for ${subWingFilter} yet.`}
                </p>
              </Card>
            );
          })()}
        </div>
      ) : (
        <div className="space-y-3">
          {club.subClubs && club.subClubs.length > 0 ? (
            <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
              {['All', ...club.subClubs].map((wing) => (
                <button
                  key={wing}
                  type="button"
                  onClick={() => setSubWingFilter(wing)}
                  className={`font-ui min-h-8 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors ${
                    subWingFilter === wing
                      ? 'border-[#1b4d3e] bg-[#1b4d3e] text-white dark:border-[#52997c] dark:bg-[#3f8468]'
                      : 'glass-surface border text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {wing}
                </button>
              ))}
            </div>
          ) : null}
          {(() => {
            const shownEvents =
              subWingFilter === 'All'
                ? clubEvents
                : clubEvents.filter((e) => (e.subClub ?? '').toLowerCase() === subWingFilter.toLowerCase());
            return shownEvents.length > 0 ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {shownEvents.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Past fest activities are preserved in the{' '}
                  <Link to="/archive" className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                    Archive
                  </Link>
                  .
                </p>
              </>
            ) : (
              <Card className="space-y-1.5">
                <p className="text-base text-slate-600 dark:text-slate-400">
                  {subWingFilter === 'All'
                    ? 'No upcoming workshops or activities scheduled yet.'
                    : `No upcoming activities for ${subWingFilter} yet.`}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Looking for past fest editions? Visit the{' '}
                  <Link to="/archive" className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                    Archive
                  </Link>
                  .
                </p>
              </Card>
            );
          })()}
        </div>
      )}
      </div>

      <ConfirmDialog
        open={confirmLeaveOpen}
        title={`Leave ${club.name}?`}
        message="You will stop receiving members-only notices and polls from this group."
        confirmLabel="Leave club"
        onCancel={() => setConfirmLeaveOpen(false)}
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          leaveClub(club.id);
        }}
      />
    </div>
  );
}

import { useRef, useState } from 'react';
import { ArrowLeft, Bell, BellOff, Clock, ExternalLink, MapPin, Search, Users } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../app/store';
import { ClubLogo } from '../../components/EntityLogo';
import { EventCard } from '../../components/EventCard';
import { PostCard } from '../../components/PostCard';
import { Badge, Button, Card, ListStateGuard, PageHeader } from '../../components/ui/Primitives';
import { usePageEntrance, useTabContentMotion } from '../../lib/animations';
import { TACHYON_EVENTS } from '../../lib/tachyonData';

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
  const { clubs, listViewState, setListViewState } = useApp();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  usePageEntrance(rootRef, []);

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
    <div ref={rootRef} className="space-y-3.5">
      <div data-anim="header">
        <PageHeader title="Clubs" subtitle="Find your group and stop missing announcements." />
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search clubs…"
          aria-label="Search clubs"
          className="min-h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`min-h-8 shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
              category === cat
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                : 'border border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <ListStateGuard
        state={listViewState}
        isEmpty={filtered.length === 0}
        emptyTitle="No matching clubs"
        emptyBody="Try clearing your search or choosing All."
        onRetry={() => setListViewState('ready')}
      >
        <div className="space-y-4">
          {groupKeys.map((group) => {
            const groupClubs = filtered.filter((club) => (club.parentBody || 'Campus Clubs') === group);
            const note = UMBRELLA_NOTES[group];
            return (
              <section key={group} className="space-y-2">
                <div className="flex flex-col gap-0.5 px-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                      {group}
                    </h2>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {groupClubs.length}
                    </span>
                  </div>
                  {note ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">{note}</p>
                  ) : null}
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {groupClubs.map((club) => (
                    <Link key={club.id} to={`/clubs/${club.slug}`} className="block">
                      <Card className="h-full rounded-xl p-3 transition-colors hover:border-blue-300 dark:hover:border-blue-800">
                        <div className="flex items-start gap-3">
                          <ClubLogo
                            slug={club.slug}
                            name={club.name}
                            logoText={club.logoText}
                            logoColor={club.logoColor}
                            logoUrl={club.logoUrl}
                            size={56}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h3 className="text-base font-bold leading-tight">{club.name}</h3>
                              <Badge tone="neutral">{club.category}</Badge>
                            </div>
                            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-sm">
                              {club.summary}
                            </p>
                            <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span>
                                {club.memberCount} members • {club.joinPolicy === 'open' ? 'Open' : 'Approval'}
                              </span>
                            </p>
                          </div>
                        </div>
                      </Card>
                    </Link>
                  ))}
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
  } = useApp();

  const [tab, setTab] = useState<'about' | 'posts' | 'activities'>('about');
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
  const clubPosts = posts.filter((p) => {
    if (p.clubId !== club.id) return false;
    if (p.deletedAt && role !== 'admin') return false;
    if (p.audience === 'members' && !canViewInternal) return false;
    return true;
  });
  const archivedEditionIds = new Set(
    editions.filter((ed) => ed.status === 'archived').map((ed) => ed.id),
  );
  const clubEvents = events.filter(
    (e) => e.clubId === club.id && e.status !== 'draft' && (!e.membersOnly || canViewInternal),
  );
  const clubTachyonEvents = club.logoUrl
    ? TACHYON_EVENTS.filter((e) => e.clubLogos.includes(club.logoUrl ?? ''))
    : [];
  const totalActivities = clubEvents.length + clubTachyonEvents.length;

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
          <ClubLogo
            slug={club.slug}
            name={club.name}
            logoText={club.logoText}
            logoColor={club.logoColor}
            logoUrl={club.logoUrl}
            size={84}
          />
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

        {/* One primary action */}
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
              <Button variant="secondary" onClick={() => leaveClub(club.id)}>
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
        clubPosts.length > 0 ? (
          <div className="space-y-3">
            {clubPosts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        ) : (
          <Card>
            <p className="text-base text-slate-600 dark:text-slate-400">
              No visible posts yet. Join the club to read members-only updates.
            </p>
          </Card>
        )
      ) : totalActivities > 0 ? (
        <div className="space-y-4">
          {!canViewInternal ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing public activities. Internal wing activities and notices are visible only to enrolled members.
            </p>
          ) : null}
          {clubEvents.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {clubEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  isArchivedEdition={Boolean(event.editionId && archivedEditionIds.has(event.editionId))}
                />
              ))}
            </div>
          ) : null}

          {clubTachyonEvents.length > 0 ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold">Tachyon 2026 (Past edition)</h2>
                <Link
                  to="/fests/tachyon/2026"
                  className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                >
                  Open archive
                </Link>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {clubTachyonEvents.map((ev) => (
                  <Card key={ev.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="neutral">{ev.dayLabel} • Ended</Badge>
                    </div>
                    <h3 className="text-base font-bold">{ev.name}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{ev.description}</p>
                    <p className="flex items-center gap-1.5 pt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{ev.time}</span>
                    </p>
                    <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{ev.venue}</span>
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <Card>
          <p className="text-base text-slate-600 dark:text-slate-400">
            {canViewInternal
              ? 'No workshops or activities scheduled yet.'
              : 'No public activities scheduled yet. Join this wing to view internal activities and notices.'}
          </p>
        </Card>
      )}
      </div>
    </div>
  );
}

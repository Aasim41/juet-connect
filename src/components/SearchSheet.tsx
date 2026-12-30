import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, FileText, Search, Users, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../app/useApp';
import { ClubLogo } from './EntityLogo';
import { Badge } from './ui/Primitives';

export function SearchSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { clubs, editions, events, posts, memberships, managedClubIds, currentUser, role } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const myClubIds = new Set(
      currentUser
        ? memberships.filter((m) => m.userId === currentUser.id && m.status === 'approved').map((m) => m.clubId)
        : [],
    );
    const matchedClubs = clubs
      .filter(
        (c) =>
          c.isActive &&
          (!q ||
            c.name.toLowerCase().includes(q) ||
            c.summary.toLowerCase().includes(q) ||
            (c.parentBody ?? '').toLowerCase().includes(q) ||
            (c.instagramHandle ?? '').toLowerCase().includes(q) ||
            (c.subClubs ?? []).some((s) => s.toLowerCase().includes(q))),
      )
      .slice(0, q ? 8 : 4);

    const matchedPosts = q
      ? posts
          .filter((p) => {
            if (!p.clubId || p.deletedAt) return false;
            if (p.audience === 'members' && role !== 'admin' && !managedClubIds.includes(p.clubId) && !myClubIds.has(p.clubId)) {
              return false;
            }
            return (
              p.title.toLowerCase().includes(q) ||
              p.body.toLowerCase().includes(q) ||
              p.hostName.toLowerCase().includes(q)
            );
          })
          .slice(0, 5)
      : [];

    const matchedEditions = editions
      .filter(
        (ed) =>
          !q ||
          `${ed.festName} ${ed.year}`.toLowerCase().includes(q) ||
          ed.themeName.toLowerCase().includes(q),
      )
      .slice(0, q ? 4 : 2);

    const matchedEvents = events
      .filter(
        (ev) =>
          ev.status !== 'draft' &&
          (!q ||
            ev.title.toLowerCase().includes(q) ||
            ev.hostName.toLowerCase().includes(q) ||
            ev.venue.toLowerCase().includes(q)),
      )
      .slice(0, q ? 6 : 3);

    return { matchedClubs, matchedEditions, matchedEvents, matchedPosts };
  }, [clubs, currentUser, editions, events, managedClubIds, memberships, posts, query, role]);

  if (!open) return null;

  const goTo = (path: string) => {
    setQuery('');
    onClose();
    navigate(path);
  };

  const hasAny =
    results.matchedClubs.length > 0 ||
    results.matchedEditions.length > 0 ||
    results.matchedEvents.length > 0 ||
    results.matchedPosts.length > 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search campus"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-3 pt-16 backdrop-blur-xs sm:p-4 sm:pt-20"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-surface w-full max-w-lg overflow-hidden rounded-2xl border shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-slate-200/80 px-3 py-2.5 dark:border-slate-800/80">
          <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clubs, wings, fests, events…"
            aria-label="Search clubs, wings, fests, and events"
            className="min-h-9 min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-3">
          {!hasAny ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No matches for “{query}”.
            </p>
          ) : null}

          {results.matchedEditions.length > 0 ? (
            <div className="space-y-1.5">
              <p className="type-overline px-1 text-[#b84a27] dark:text-[#e89575]">Fests</p>
              {results.matchedEditions.map((ed) => (
                <button
                  key={ed.id}
                  type="button"
                  onClick={() => goTo(`/fests/${ed.festSlug}/${ed.year}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <CalendarDays className="h-4 w-4 shrink-0 text-[#b84a27] dark:text-[#e07b55]" aria-hidden="true" />
                    <span className="truncate text-sm font-semibold">
                      {ed.festName} {ed.year}
                    </span>
                  </span>
                  <Badge tone={ed.status === 'archived' ? 'burgundy' : 'ochre'}>
                    {ed.status === 'archived' ? 'Archive' : ed.themeName}
                  </Badge>
                </button>
              ))}
            </div>
          ) : null}

          {results.matchedPosts.length > 0 ? (
            <div className="space-y-1.5">
              <p className="type-overline px-1 text-[#643159] dark:text-[#bd79ae]">Notices</p>
              {results.matchedPosts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => goTo(`/clubs/${post.hostSlug}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-[#643159] dark:text-[#bd79ae]" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{post.title}</span>
                      <span className="block truncate text-xs text-slate-500">{post.hostName}</span>
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}

          {results.matchedClubs.length > 0 ? (
            <div className="space-y-1.5">
              <p className="type-overline px-1 text-[#215e5d] dark:text-[#7bc0bd]">Clubs & wings</p>
              {results.matchedClubs.map((club) => (
                <button
                  key={club.id}
                  type="button"
                  onClick={() => goTo(`/clubs/${club.slug}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <ClubLogo
                      slug={club.slug}
                      name={club.name}
                      logoText={club.logoText}
                      logoColor={club.logoColor}
                      logoUrl={club.logoUrl}
                      size={32}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{club.name}</span>
                      <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {club.parentBody ?? club.category}
                      </span>
                    </span>
                  </span>
                  <Users className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              ))}
            </div>
          ) : null}

          {results.matchedEvents.length > 0 ? (
            <div className="space-y-1.5">
              <p className="type-overline px-1 text-[#1b4d3e] dark:text-[#78be9f]">Events</p>
              {results.matchedEvents.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => goTo(`/events/${ev.id}`)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left hover:bg-slate-100/80 dark:hover:bg-slate-800/80"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{ev.title}</span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {ev.hostName} • {ev.venue}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

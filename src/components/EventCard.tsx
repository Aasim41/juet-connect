import { useState } from 'react';
import { Calendar, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getEventKindAccent } from '../lib/categoryColors';
import { formatIstDateTime, formatPaise } from '../lib/dates';
import type { EventItem } from '../lib/types';
import { EventPosterIcon } from './EventPosterIcon';
import { Badge, Card } from './ui/Primitives';

export function EventCard({
  event,
  themePrimary,
  themePrimaryText,
  themeAccent,
  themeAccentText,
  isArchivedEdition = false,
}: {
  event: EventItem;
  themePrimary?: string;
  themePrimaryText?: string;
  themeAccent?: string;
  themeAccentText?: string;
  isArchivedEdition?: boolean;
}) {
  const [nowMs] = useState(() => Date.now());
  const seatsLeft = event.capacity === null ? null : Math.max(0, event.capacity - event.registeredCount);
  const isFull = seatsLeft === 0;
  const isTeam = event.teamMax > 1;
  const isPastEvent = isArchivedEdition || new Date(event.endsAt).getTime() < nowMs;
  const themed = Boolean(themePrimary);
  const kindAccent = getEventKindAccent(event.kind);

  return (
    <Link to={`/events/${event.id}`} className="block focus-visible:rounded-2xl">
      <div
        style={
          themed && themePrimary
            ? { borderColor: `color-mix(in srgb, ${themePrimary} 35%, transparent)` }
            : undefined
        }
        className={themed ? 'rounded-2xl border' : ''}
      >
        <Card
          className={`relative overflow-hidden transition-colors ${
            themed ? 'border-transparent shadow-none' : 'pl-5 hover:-translate-y-0.5'
          }`}
        >
          {!themed ? (
            <span
              className={`absolute inset-y-0 left-0 w-1 ${kindAccent.stripClass}`}
              aria-hidden="true"
            />
          ) : null}
          <div className="flex gap-3">
            {event.bannerUrl ? (
              <img
                src={event.bannerUrl}
                alt={`${event.title} banner`}
                className="h-12 w-12 shrink-0 rounded-xl border border-slate-200 object-cover dark:border-slate-700"
              />
            ) : (
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                style={{
                  background: themePrimary ?? kindAccent.headerGradient,
                  color: themePrimaryText ?? '#ffffff',
                }}
                aria-hidden="true"
              >
                <EventPosterIcon icon={event.posterIcon} className="h-6 w-6" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {themed && themeAccent ? (
                  <span
                    className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold capitalize"
                    style={{
                      backgroundColor: themeAccent,
                      color: themeAccentText ?? '#181715',
                    }}
                  >
                    {event.kind}
                  </span>
                ) : (
                  <span className="text-xs font-semibold text-blue-800 dark:text-blue-300">
                    {event.hostName}
                  </span>
                )}
                {isArchivedEdition ? (
                  <Badge tone="neutral">Past edition</Badge>
                ) : isPastEvent ? (
                  <Badge tone="neutral">Past event</Badge>
                ) : null}
                {event.status === 'cancelled' ? <Badge tone="red">Cancelled</Badge> : null}
                {event.subClub ? <Badge tone="neutral">{event.subClub}</Badge> : null}
                {isTeam ? <Badge tone="neutral">Team {event.teamMin}–{event.teamMax}</Badge> : null}
              </div>

              <h3 className="mt-1 text-base font-bold leading-snug text-slate-900 dark:text-slate-50">
                {event.title}
              </h3>

              <div className="mt-1.5 space-y-0.5 text-xs text-slate-600 dark:text-slate-400">
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{formatIstDateTime(event.startsAt)}</span>
                </p>
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{event.venue}</span>
                </p>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-slate-900 dark:text-slate-100">
                  {formatPaise(event.feePaise)}
                  {event.feePaise > 0 ? ` / ${event.feeBasis}` : ''}
                </span>
                <span
                  className={`flex items-center gap-1 ${
                    isFull
                      ? 'text-rose-700 dark:text-rose-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Users className="h-4 w-4" aria-hidden="true" />
                  {isPastEvent
                    ? 'Ended'
                    : seatsLeft === null
                      ? 'Open'
                      : isFull
                        ? 'Full'
                        : seatsLeft === 1
                          ? '1 seat left'
                          : `${seatsLeft} seats left`}
                </span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </Link>
  );
}

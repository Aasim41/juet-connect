import {
  INITIAL_EVENTS,
  INITIAL_EDITIONS,
} from '../../lib/campusData';
import type { EventItem, FestEdition } from '../../lib/types';

/**
 * Ensures baseline past editions and flagship events are always present
 * alongside live Supabase rows (prevents an empty/partial remote table from
 * hiding archived editions like Tachyon 2026, D'Equinox 2026, or Cine Sanskriti).
 */
export function mergeEventsWithBaseline(liveEvents: EventItem[]): EventItem[] {
  if (liveEvents.length === 0) return INITIAL_EVENTS;
  const liveTitles = new Set(liveEvents.map((e) => e.title.trim().toLowerCase()));
  const liveIds = new Set(liveEvents.map((e) => e.id));
  const missing = INITIAL_EVENTS.filter(
    (ev) => !liveIds.has(ev.id) && !liveTitles.has(ev.title.trim().toLowerCase()),
  );
  return [...liveEvents, ...missing];
}

export function mergeEditionsWithBaseline(liveEditions: FestEdition[]): FestEdition[] {
  if (liveEditions.length === 0) return INITIAL_EDITIONS;
  const liveKeys = new Set(
    liveEditions.map((e) => `${e.festSlug.toLowerCase()}-${e.year}`),
  );
  const liveIds = new Set(liveEditions.map((e) => e.id));
  const missing = INITIAL_EDITIONS.filter(
    (ed) =>
      !liveIds.has(ed.id) && !liveKeys.has(`${ed.festSlug.toLowerCase()}-${ed.year}`),
  );
  return [...liveEditions, ...missing];
}

// The booking rule from the Rail Yard project, restated for the browser demo.
// The real one is a PostgreSQL constraint over the half-open occupied window:
//   EXCLUDE USING gist (yard_id WITH =, track_id WITH =,
//     tstzrange(occupied_from, occupied_until, '[)') WITH &&)
// Times are minutes after midnight.

export interface Track { code: string; setup: number; clearance: number }
export interface Train { id: string; minutes: number }
export interface Booking { train: string; track: string; start: number }

export const OPEN = 8 * 60;
export const CLOSE = 14 * 60;
export const STEP = 5;
export const CONSTRAINT = 'ex_reservations_no_track_overlap';

// Codes and buffers match the project's demo data.
export const tracks: Track[] = [
  { code: 'T02', setup: 10, clearance: 10 },
  { code: 'T04', setup: 10, clearance: 10 },
  { code: 'T05', setup: 5, clearance: 10 },
];
export const trains: Train[] = [
  { id: 'FR-202', minutes: 60 },
  { id: 'FR-303', minutes: 90 },
  { id: 'FR-404', minutes: 75 },
  { id: 'FR-101', minutes: 60 },
  { id: 'FR-505', minutes: 75 },
  { id: 'FR-606', minutes: 105 },
];
export const initial: Booking[] = [
  { train: 'FR-202', track: 'T02', start: 9 * 60 },
  { train: 'FR-303', track: 'T04', start: 10 * 60 + 30 },
  { train: 'FR-404', track: 'T05', start: 8 * 60 + 30 },
];

export const trackOf = (code: string) => tracks.find((t) => t.code === code)!;
export const trainOf = (id: string) => trains.find((t) => t.id === id)!;

/** The time a booking really takes up: the schedule plus the track's buffers. */
export function occupied(b: Booking) {
  const t = trackOf(b.track);
  return { from: b.start - t.setup, until: b.start + trainOf(b.train).minutes + t.clearance };
}

/** Bookings the new one would overlap. Windows that only touch do not overlap. */
export function conflicts(b: Booking, all: Booking[]) {
  const w = occupied(b);
  return all.filter((o) => {
    if (o.train === b.train || o.track !== b.track) return false;
    const v = occupied(o);
    return w.from < v.until && v.from < w.until;
  });
}

/** Snap a start time to the grid and keep the whole window on the board. */
export function fit(b: Booking): Booking {
  const t = trackOf(b.track);
  const last = CLOSE - trainOf(b.train).minutes - t.clearance;
  const start = Math.round(b.start / STEP) * STEP;
  return { ...b, start: Math.min(last, Math.max(OPEN + t.setup, start)) };
}

export const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const span = (from: number, until: number) => `${clock(from)}–${clock(until)}`;

/** Position on the board, as CSS custom properties. */
export function barStyle(b: Booking) {
  const w = occupied(b), t = trackOf(b.track), all = CLOSE - OPEN;
  return `--l:${((w.from - OPEN) / all) * 100}%;--w:${((w.until - w.from) / all) * 100}%;--s:${t.setup};--m:${trainOf(b.train).minutes};--c:${t.clearance}`;
}

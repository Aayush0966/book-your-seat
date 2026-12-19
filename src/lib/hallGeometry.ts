// Physical model of an auditorium, in metres.
//
// The seat map, the 3D "view from your seat" and the view-quality score all
// read from this one model, so what the map promises is what the 3D shows.
// Screen at z = 0 facing +z, floor of the front row at y = 0, x to the right.

import type { ScreenType, SeatType } from '@/types/movie';

export const SEATS_PER_ROW = 10;
/** Column index after which an aisle runs (2 | 6 | 2 blocks). */
export const AISLES_AFTER = [1, 7];

const SEAT_PITCH = 0.56; // centre to centre, a standard cinema chair
const AISLE_GAP = 0.95; // extra width an aisle adds between blocks
const ROW_PITCH = 1.05; // back-to-back row spacing
const RISER = 0.34; // stadium step height per row
const EYE_HEIGHT = 1.15; // seated eye height above the row's floor
const ROW_CURVE_RADIUS = 18; // rows bow gently towards the screen

export interface ScreenSpec {
  width: number;
  height: number;
  bottom: number;
  /** Distance from the screen to the front row. */
  frontRow: number;
  /** Screen width, as an angle of view, that the format is designed for. */
  idealAngle: number;
  label: string;
}

// DCI "flat" (1.85:1) for standard and 3D halls, 1.90:1 for IMAX digital.
export const SCREENS: Record<ScreenType, ScreenSpec> = {
  STANDARD: { width: 9, height: 9 / 1.85, bottom: 1, frontRow: 5.6, idealAngle: 40, label: '2D' },
  THREED: { width: 9.6, height: 9.6 / 1.85, bottom: 1, frontRow: 5.9, idealAngle: 40, label: '3D' },
  IMAX: { width: 14, height: 14 / 1.9, bottom: 0.7, frontRow: 6.2, idealAngle: 54, label: 'IMAX' },
};

export interface SeatView {
  /** Screen width as an angle of your view, in degrees. */
  screenAngle: number;
  /** Distance from your eyes to the middle of the screen, in metres. */
  distance: number;
  /** How far to the side of the screen's centre line you sit, in degrees. */
  offCentre: number;
  /** How far you look up to the top edge of the screen, in degrees. */
  lookUp: number;
  score: number;
  verdict: string;
}

export interface HallSeat {
  /** Booking id the rest of the app uses, e.g. "gold/A-5". */
  id: string;
  /** Short label, e.g. "A5". */
  label: string;
  row: number;
  col: number;
  rowLetter: string;
  tier: SeatType;
  x: number;
  z: number;
  /** Floor height of the seat's row. */
  floor: number;
  /** Rotation about y so the chair faces the screen. */
  yaw: number;
  eye: [number, number, number];
  view: SeatView;
}

export interface Hall {
  rows: number;
  rowPitch: number;
  seatPitch: number;
  seats: HallSeat[];
  screen: ScreenSpec;
  halfWidth: number;
  depth: number;
  rowZ: (row: number) => number;
  rowFloor: (row: number) => number;
  curve: (x: number) => number;
  aisleX: number[];
}

const deg = (r: number) => (r * 180) / Math.PI;
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const tierForRow = (row: number, rows: number): SeatType => {
  if (row < Math.floor(rows / 3)) return 'gold';
  if (row < Math.ceil((2 * rows) / 3)) return 'platinum';
  return 'silver';
};

export const seatX = (col: number) =>
  (col - (SEATS_PER_ROW - 1) / 2) * SEAT_PITCH + (col <= AISLES_AFTER[0] ? -AISLE_GAP : col > AISLES_AFTER[1] ? AISLE_GAP : 0);

function rateView(eye: [number, number, number], screen: ScreenSpec): SeatView {
  const [x, y, z] = eye;
  const half = screen.width / 2;
  const centreY = screen.bottom + screen.height / 2;
  // Angle between the left and right edges, seen from above.
  const screenAngle = deg(Math.abs(Math.atan2(half - x, z) - Math.atan2(-half - x, z)));
  const distance = Math.hypot(x, centreY - y, z);
  const offCentre = deg(Math.atan2(Math.abs(x), z));
  const lookUp = deg(Math.atan2(screen.bottom + screen.height - y, z));

  // THX/SMPTE put the reference at ~40° of screen width (IMAX aims wider);
  // too close strains the neck, too far shrinks the picture.
  const ideal = screen.idealAngle;
  const fill = Math.exp(-(((screenAngle - ideal) / (screenAngle > ideal ? 26 : ideal * 0.38)) ** 2));
  const side = clamp(1 - Math.max(0, offCentre - 8) / 40);
  const neck = clamp(1 - Math.max(0, lookUp - 30) / 40, 0.2);
  const score = Math.round(100 * fill * side * neck);

  let verdict = 'Good view';
  if (score >= 88) verdict = 'Sweet spot';
  else if (score >= 75) verdict = 'Great view';
  else if (lookUp > 38) verdict = 'Very close, look up';
  else if (screenAngle > ideal + 12) verdict = 'Close and immersive';
  else if (side < 0.8) verdict = 'Angled view';
  else if (screenAngle < ideal - 12) verdict = 'Far, smaller picture';

  return { screenAngle, distance, offCentre, lookUp, score, verdict };
}

export function buildHall(totalSeats: number, type: ScreenType = 'STANDARD'): Hall {
  const rows = Math.max(1, Math.ceil(totalSeats / SEATS_PER_ROW));
  const screen = SCREENS[type] ?? SCREENS.STANDARD;
  const curve = (x: number) => (x * x) / (2 * ROW_CURVE_RADIUS);
  const rowZ = (row: number) => screen.frontRow + row * ROW_PITCH;
  // Front row sits on the flat floor, every row behind it on a riser.
  const rowFloor = (row: number) => Math.max(0, row) * RISER;

  const seats: HallSeat[] = [];
  for (let row = 0; row < rows; row++) {
    const rowLetter = String.fromCharCode(65 + row);
    const tier = tierForRow(row, rows);
    for (let col = 0; col < SEATS_PER_ROW; col++) {
      const x = seatX(col);
      const z = rowZ(row) + curve(x);
      const floor = rowFloor(row);
      const eye: [number, number, number] = [x, floor + EYE_HEIGHT, z + 0.12];
      seats.push({
        id: `${tier}/${rowLetter}-${col + 1}`,
        label: `${rowLetter}${col + 1}`,
        row,
        col,
        rowLetter,
        tier,
        x,
        z,
        floor,
        yaw: Math.atan2(x, z + ROW_CURVE_RADIUS - screen.frontRow),
        eye,
        view: rateView(eye, screen),
      });
    }
  }

  const blockEdge = Math.abs(seatX(0)) + SEAT_PITCH / 2;
  const halfWidth = Math.max(blockEdge + 1.2, screen.width / 2 + 0.7);
  const aisleX = [
    (seatX(AISLES_AFTER[0]) + seatX(AISLES_AFTER[0] + 1)) / 2,
    (seatX(AISLES_AFTER[1]) + seatX(AISLES_AFTER[1] + 1)) / 2,
  ];
  return { rows, rowPitch: ROW_PITCH, seatPitch: SEAT_PITCH, seats, screen, halfWidth, depth: rowZ(rows - 1) + 2.2, rowZ, rowFloor, curve, aisleX };
}

/**
 * Best `count` free seats. Prefers one run side by side in a block (never
 * across an aisle), judged by the weakest view in the group and then the
 * average. When no single run fits — the widest block holds 6, so 7+ never
 * fits together — it still returns the best seats available, in the largest
 * chunks possible, split across rows/aisles and kept close to each other.
 * Returns fewer than `count` only when fewer free seats exist.
 */
export function bestSeats(hall: Hall, count: number, isTaken: (id: string) => boolean): HallSeat[] {
  const blocks: [number, number][] = [
    [0, AISLES_AFTER[0]],
    [AISLES_AFTER[0] + 1, AISLES_AFTER[1]],
    [AISLES_AFTER[1] + 1, SEATS_PER_ROW - 1],
  ];

  // Best single run of exactly `n`, optionally biased towards seats already
  // picked so split groups stay near each other.
  const bestRun = (n: number, taken: (id: string) => boolean, near: HallSeat[]): HallSeat[] => {
    let best: HallSeat[] = [];
    let bestRank = -Infinity;
    for (let row = 0; row < hall.rows; row++) {
      const line = hall.seats.slice(row * SEATS_PER_ROW, (row + 1) * SEATS_PER_ROW);
      for (const [a, b] of blocks) {
        for (let start = a; start + n - 1 <= b; start++) {
          const group = line.slice(start, start + n);
          if (group.some((seat) => taken(seat.id))) continue;
          const scores = group.map((seat) => seat.view.score);
          // View scores are rounded, so many groups tie, and the first one
          // found (left block) used to win. Break ties towards the centre line.
          const offCentre = Math.abs(group.reduce((t, seat) => t + seat.x, 0) / n);
          let rank = Math.min(...scores) * 2 + scores.reduce((t, v) => t + v, 0) / n - offCentre * 1.5;
          if (near.length) {
            const cx = near.reduce((t, seat) => t + seat.x, 0) / near.length;
            const cz = near.reduce((t, seat) => t + seat.z, 0) / near.length;
            const gx = group.reduce((t, seat) => t + seat.x, 0) / n;
            const gz = group.reduce((t, seat) => t + seat.z, 0) / n;
            rank -= Math.hypot(gx - cx, gz - cz) * 4;
          }
          if (rank > bestRank) {
            bestRank = rank;
            best = group;
          }
        }
      }
    }
    return best;
  };

  const picked: HallSeat[] = [];
  const pickedIds = new Set<string>();
  while (picked.length < count) {
    let chunk: HallSeat[] = [];
    for (let n = count - picked.length; n >= 1 && !chunk.length; n--) {
      chunk = bestRun(n, (id) => isTaken(id) || pickedIds.has(id), picked);
    }
    if (!chunk.length) break;
    for (const seat of chunk) {
      picked.push(seat);
      pickedIds.add(seat.id);
    }
  }
  return picked.sort((a, b) => a.row - b.row || a.col - b.col);
}

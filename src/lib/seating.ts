import type { Price, SeatType } from '@/types/movie';

const seatsPerRow = 10;

export function seatRows(totalSeats: number) {
  const rowCount = Math.ceil(totalSeats / seatsPerRow);
  return Array.from({ length: rowCount }, (_, row) => {
    const label = rowLabel(row);
    const category: SeatType = row < Math.floor(rowCount / 3)
      ? 'gold'
      : row < Math.ceil(2 * rowCount / 3) ? 'platinum' : 'silver';
    const count = Math.min(seatsPerRow, totalSeats - row * seatsPerRow);
    return {
      label,
      category,
      seats: Array.from({ length: count }, (_, column) => `${category}/${label}-${column + 1}`),
    };
  });
}

function rowLabel(index: number): string {
  const letter = String.fromCharCode(65 + index % 26);
  return index < 26 ? letter : rowLabel(Math.floor(index / 26) - 1) + letter;
}

export function screenPrices(pricing: unknown, screenId: number) {
  return Array.isArray(pricing) ? (pricing as Price[]).find((entry) => entry?.screenId === screenId)?.prices : undefined;
}

// Ticket prices: one source for the ticket-rates page, the seat map, checkout,
// the TMDB sync and the seed, so they can't drift apart again.
import type { Price, Pricing, SeatType } from '@/types/movie';

export type ScreenFormat = 'STANDARD' | 'THREED' | 'IMAX';

export const DEFAULT_PRICES: Record<ScreenFormat, Pricing> = {
  STANDARD: { platinum: 300, gold: 200, silver: 150 },
  THREED: { platinum: 400, gold: 300, silver: 250 },
  IMAX: { platinum: 600, gold: 400, silver: 300 },
};

/** Most expensive first, the order every price list uses. */
export const TIER_ORDER: SeatType[] = ['platinum', 'gold', 'silver'];

export const TIER_LABEL: Record<SeatType, string> = { platinum: 'Platinum', gold: 'Gold', silver: 'Silver' };

/** Pricing JSON stored on each show (default screens are 1 Standard, 2 3D, 3 IMAX). */
export const buildDefaultPricing = (screens: { id: number; type: string }[]): Price[] =>
  screens.map((screen) => ({
    screenId: screen.id,
    type: screen.type,
    prices: DEFAULT_PRICES[(screen.type as ScreenFormat) in DEFAULT_PRICES ? (screen.type as ScreenFormat) : 'STANDARD'],
  }));

/**
 * Seat prices for a show. Shows store a price list for every screen; pick the
 * entry for this show's format first. Matching on screen id alone gave the 3D
 * prices to IMAX seats whenever the database's screen ids weren't 1, 2, 3.
 */
export const pricesForShow = (show: { screenId: number; screen?: { type?: string } | null; pricing?: unknown } | null | undefined): Pricing | null => {
  if (!show) return null;
  const list = Array.isArray(show.pricing) ? (show.pricing as Price[]) : [];
  const format = show.screen?.type;
  const entry = (format && list.find((p) => p.type === format)) || list.find((p) => p.screenId === show.screenId);
  if (entry?.prices) return entry.prices;
  return format && format in DEFAULT_PRICES ? DEFAULT_PRICES[format as ScreenFormat] : null;
};

/** "platinum/C-5" → its price, or 0 for an unknown tier. */
export const seatPrice = (seatId: string, prices: Pricing | null) => {
  const tier = seatId.split('/')[0] as SeatType;
  return prices && tier in prices ? prices[tier] : 0;
};

export const formatRs = (n: number) => `Rs. ${n.toLocaleString('en-US')}`;

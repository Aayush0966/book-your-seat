// The cinema is in Nepal, so showtimes, show days and every date or time on
// screen are in Nepal time (UTC+5:45, no daylight saving) whatever the
// timezone of the server (UTC on Vercel) or of the person browsing.
//
// Before this, showtimes were built with `setHours` on the server, which put
// "14:30" at 14:30 UTC: 8:15 PM in Kathmandu, and "21:30" at 3:15 AM.

export const CINEMA_TZ = 'Asia/Kathmandu';
const OFFSET_SEC = (5 * 60 + 45) * 60;
export const DAY_SEC = 24 * 60 * 60;

/** Unix seconds of midnight (Nepal time) on the day containing `sec`. */
export const cinemaDayStart = (sec: number) => Math.floor((sec + OFFSET_SEC) / DAY_SEC) * DAY_SEC - OFFSET_SEC;

/** Unix seconds for hour:minute (Nepal time) on the day starting at `dayStartSec`. */
export const cinemaAt = (dayStartSec: number, hour: number, minute = 0) => dayStartSec + hour * 3600 + minute * 60;

/** Hour and minute (Nepal time) of a timestamp. */
export const cinemaClock = (sec: number) => {
  const minutes = Math.floor(((sec + OFFSET_SEC) % DAY_SEC + DAY_SEC) % DAY_SEC / 60);
  return { hour: Math.floor(minutes / 60), minute: minutes % 60 };
};

/** Same time of day as `showTime`, moved onto the day starting at `dayStartSec`. */
export const onCinemaDay = (showTime: number, dayStartSec: number) => {
  const { hour, minute } = cinemaClock(showTime);
  return cinemaAt(dayStartSec, hour, minute);
};

export const nowSec = () => Math.floor(Date.now() / 1000);

const fmt = (sec: number, opts: Intl.DateTimeFormatOptions, locale = 'en-GB') =>
  new Intl.DateTimeFormat(locale, { timeZone: CINEMA_TZ, ...opts }).format(new Date(sec * 1000));

/** "8:15 PM" */
export const formatCinemaTime = (sec: number) => fmt(sec, { hour: 'numeric', minute: '2-digit', hour12: true }, 'en-US');

/** "Fri 18 Dec", with the year added when it isn't this year (or always, with `withYear`). */
export const formatCinemaDate = (sec: number, { withYear = false, weekday = true } = {}) => {
  const sameYear = fmt(sec, { year: 'numeric' }) === fmt(nowSec(), { year: 'numeric' });
  return fmt(sec, {
    weekday: weekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
    year: withYear || !sameYear ? 'numeric' : undefined,
  }).replace(',', '');
};

/** Pieces for a date chip: weekday, day of month, month, year. */
export const cinemaDateParts = (sec: number) => ({
  weekday: fmt(sec, { weekday: 'short' }),
  day: fmt(sec, { day: 'numeric' }),
  month: fmt(sec, { month: 'short' }),
  year: Number(fmt(sec, { year: 'numeric' })),
});

// The run window and time-of-day are stored as Unix timestamps. Use the same
// calendar day on the server and in every browser when keying reservations.
export const DAY_SECONDS = 86_400;
export const startOfShowDay = (timestamp: number) => Math.floor(timestamp / DAY_SECONDS) * DAY_SECONDS;
// Older clients saved the buyer’s local midnight. Match the nearest UTC
// calendar day so existing reservations in Nepal still occupy their seats.
export const bookingShowDay = (timestamp: number) => startOfShowDay(timestamp + DAY_SECONDS / 2);
export const showTimeOnDay = (showTime: number, day: number) => day + showTime % DAY_SECONDS;

export function runsOnDay(show: { startDate: number; endDate: number }, day: number) {
  return day >= startOfShowDay(show.startDate) && day <= startOfShowDay(show.endDate);
}

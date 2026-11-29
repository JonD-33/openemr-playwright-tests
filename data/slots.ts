/**
 * A free-looking appointment slot for this run. The provider can't be double-booked, so a
 * fixed date and time would collide with the appointment a previous run left behind.
 * Picks a weekday next year and a half-hour between 08:00 and 16:30.
 */
export function uniqueSlot(): { date: string; time: string } {
  const year = new Date().getFullYear() + 1;
  for (;;) {
    const month = 1 + Math.floor(Math.random() * 12);
    const day = 1 + Math.floor(Math.random() * 28);
    const weekday = new Date(year, month - 1, day).getDay();
    if (weekday === 0 || weekday === 6) continue;
    const half = Math.floor(Math.random() * 18); // 08:00 .. 16:30
    const hh = String(8 + Math.floor(half / 2)).padStart(2, '0');
    const mm = half % 2 ? '30' : '00';
    return { date: `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`, time: `${hh}:${mm}` };
  }
}

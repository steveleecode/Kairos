export function generateWeeklyEvents(
  startDate: Date,
  endDate: Date,
  daysOfWeek: number[]
) {
  const dates: Date[] = [];
  const cur = new Date(startDate);

  while (cur <= endDate) {
    if (daysOfWeek.includes(cur.getDay())) {
      dates.push(new Date(cur));
    }
    cur.setDate(cur.getDate() + 1);
  }

  return dates;
}

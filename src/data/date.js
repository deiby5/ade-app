export function localDateString(date = new Date()) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
}

export function daysAgo(count, from = new Date()) {
  const date = new Date(from);
  date.setDate(date.getDate() - count);
  return localDateString(date);
}

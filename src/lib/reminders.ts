// Pure helpers (client + server) for occasion reminders.
export type ReminderLike = { id: string; title: string; occasion: string; date: string | Date; recurring: boolean; notes?: string | null };

export function nextOccurrence(date: string | Date, recurring: boolean, today = new Date()): Date | null {
  const d = new Date(date);
  const base = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));
  if (!recurring) return d >= base ? d : null;
  let next = new Date(Date.UTC(base.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  if (next < base) next = new Date(Date.UTC(base.getUTCFullYear() + 1, d.getUTCMonth(), d.getUTCDate()));
  return next;
}

export function daysUntil(d: Date, today = new Date()): number {
  const base = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  return Math.round((d.getTime() - base) / 86_400_000);
}

export function upcoming<T extends ReminderLike>(list: T[], withinDays = 60) {
  return list
    .map((r) => ({ ...r, next: nextOccurrence(r.date, r.recurring) }))
    .filter((r): r is T & { next: Date } => !!r.next && daysUntil(r.next) <= withinDays)
    .sort((a, b) => a.next.getTime() - b.next.getTime());
}

/** Due-date pill state (§3.2, AC16). Pure: callers pass `now`, so tests pin the clock. */

import { pickedDateEnd } from './board-grouping';
import { localDateKey } from './calendar';

/**
 * Due dates are days, never times. A picked day is saved as the end of that day in the person's
 * profile timezone, the same instant the API gives Today and Next 7 days, so a card is overdue only
 * once its day is over. Older cards saved with a time still show and edit by their day.
 */
export function dueDateInput(dueAt: string | null, timezone: string): string | null {
  return dueAt ? localDateKey(new Date(dueAt), timezone) : null;
}

/** The `dueAt` to save for a picked day ("YYYY-MM-DD"). */
export function dueAtForDate(date: string, timezone: string): string {
  return pickedDateEnd(date, timezone).toISOString();
}

export type DueState = 'done' | 'overdue' | 'soon' | 'later';

const SOON_MS = 48 * 60 * 60 * 1000;

export function dueState(dueAt: string | null, dueCompletedAt: string | null, now: Date): DueState | null {
  if (!dueAt) return null;
  if (dueCompletedAt) return 'done';
  const remaining = new Date(dueAt).getTime() - now.getTime();
  if (remaining < 0) return 'overdue';
  if (remaining < SOON_MS) return 'soon';
  return 'later';
}

export const DUE_CLASSES: Record<DueState, string> = {
  later: 'bg-subtle text-secondary-foreground',
  soon: 'bg-warning-muted text-warning-text',
  overdue: 'bg-danger-muted text-danger-text',
  done: 'bg-success-muted text-success-text',
};

/** The full day, for a pill's tooltip: "Mon, Nov 30, 2026". No time: due dates are days. */
export function formatDueLong(dueAt: string): string {
  return new Date(dueAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDue(dueAt: string, now: Date): string {
  const d = new Date(dueAt);
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

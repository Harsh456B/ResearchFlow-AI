export type DeadlineBucket = "overdue" | "today" | "upcoming" | "completed";

/** Compare date-only values as calendar dates, avoiding UTC/local midnight shifts. */
export function classifyDeadline(date: string, today: string, completed = false): DeadlineBucket {
  if (completed) return "completed";
  if (date < today) return "overdue";
  if (date === today) return "today";
  return "upcoming";
}

export function localDateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function dateOnly(value: string | null): string | null {
  return value ? value.slice(0, 10) : null;
}

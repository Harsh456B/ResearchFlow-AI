import { describe, expect, it } from "vitest";
import { classifyDeadline, dateOnly, localDateKey } from "@/lib/deadlines";

describe("deadline date boundaries", () => {
  it("classifies overdue, today, future, and completed records at the boundary", () => {
    expect(classifyDeadline("2026-12-01", "2026-12-02")).toBe("overdue");
    expect(classifyDeadline("2026-12-02", "2026-12-02")).toBe("today");
    expect(classifyDeadline("2026-12-03", "2026-12-02")).toBe("upcoming");
    expect(classifyDeadline("2026-12-01", "2026-12-02", true)).toBe("completed");
  });

  it("keeps persisted UTC-noon date-only values stable across local time zones", () => {
    expect(dateOnly("2026-12-02T12:00:00.000Z")).toBe("2026-12-02");
    expect(localDateKey(new Date(2026, 11, 2, 23, 59))).toBe("2026-12-02");
  });
});

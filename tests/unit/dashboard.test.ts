import { describe, expect, it } from "vitest";
import { buildDashboardData, type DashboardManuscript, type DashboardSubmission, type DashboardTask } from "@/lib/dashboard";

const manuscript: DashboardManuscript = { id: "m1", title: "Synthetic study", status: "drafting", archived_at: null, updated_at: "2026-12-02T10:00:00Z" };
const project = { id: manuscript.id, title: manuscript.title, status: manuscript.status, archived_at: null };
const submission = (id: string, status: string, decision: string | null, revision: string | null): DashboardSubmission => ({ id, project_id: manuscript.id, journal_name: `Journal ${id}`, status, decision_due_at: decision, revision_due_at: revision, project });
const task = (id: string, status: string, due: string | null): DashboardTask => ({ id, title: `Task ${id}`, status, due_at: due, submission: { id: "s1", journal_name: "Journal s1", project } });

describe("dashboard data", () => {
  it("counts active manuscripts, under-review submissions, and open tasks from records", () => {
    const archived = { ...manuscript, id: "m2", status: "archived", archived_at: "2026-12-01T00:00:00Z" };
    const result = buildDashboardData(
      [manuscript, archived],
      [submission("s1", "under_review", null, null), submission("s2", "revision_requested", null, null)],
      [task("t1", "open", null), task("t2", "done", null)],
      "2026-12-02",
    );
    expect(result.activeManuscriptCount).toBe(1);
    expect(result.inReviewSubmissionCount).toBe(1);
    expect(result.openTaskCount).toBe(1);
    expect(result.recentManuscripts).toEqual([manuscript]);
  });

  it("selects the nearest actionable deadline and excludes overdue and completed deadlines", () => {
    const result = buildDashboardData(
      [manuscript],
      [submission("overdue", "under_review", "2026-12-01T12:00:00Z", null), submission("done", "accepted", "2026-12-03T12:00:00Z", null), submission("next", "under_review", "2026-12-04T12:00:00Z", "2026-12-05T12:00:00Z")],
      [task("today", "open", "2026-12-02T12:00:00Z")],
      "2026-12-02",
    );
    expect(result.upcomingDeadlines.map((item) => item.id)).toEqual(["Revision task-today", "Expected decision-next", "Revision deadline-next"]);
    expect(result.upcomingDeadlines[0]?.bucket).toBe("today");
  });

  it("returns zero counts and no rows when there is no data", () => {
    expect(buildDashboardData([], [], [], "2026-12-02")).toEqual({ activeManuscriptCount: 0, inReviewSubmissionCount: 0, openTaskCount: 0, recentManuscripts: [], upcomingDeadlines: [] });
  });
});

import { classifyDeadline, dateOnly, type DeadlineBucket } from "@/lib/deadlines";

export type DashboardManuscript = {
  id: string;
  title: string;
  status: string;
  archived_at: string | null;
  updated_at: string;
};

export type DashboardSubmission = {
  id: string;
  project_id: string;
  journal_name: string;
  status: string;
  decision_due_at: string | null;
  revision_due_at: string | null;
  project: Pick<DashboardManuscript, "id" | "title" | "status" | "archived_at">;
};

export type DashboardTask = {
  id: string;
  title: string;
  status: string;
  due_at: string | null;
  submission: {
    id: string;
    journal_name: string;
    project: Pick<DashboardManuscript, "id" | "title" | "status" | "archived_at">;
  };
};

export type DashboardDeadline = {
  id: string;
  date: string;
  title: string;
  subtitle: string;
  href: string;
  kind: "Expected decision" | "Revision deadline" | "Revision task";
  completed: boolean;
};

export type DashboardData = {
  activeManuscriptCount: number;
  inReviewSubmissionCount: number;
  openTaskCount: number;
  recentManuscripts: DashboardManuscript[];
  upcomingDeadlines: (DashboardDeadline & { bucket: DeadlineBucket })[];
};

export function buildDashboardData(
  manuscripts: DashboardManuscript[],
  submissions: DashboardSubmission[],
  tasks: DashboardTask[],
  today: string,
): DashboardData {
  const activeManuscripts = manuscripts.filter((item) => !item.archived_at && item.status !== "archived");
  const deadlines: DashboardDeadline[] = [];

  for (const submission of submissions) {
    const completed = Boolean(submission.project.archived_at || submission.project.status === "archived" || ["accepted", "rejected", "withdrawn"].includes(submission.status));
    const records = [
      { value: submission.decision_due_at, kind: "Expected decision" as const },
      { value: submission.revision_due_at, kind: "Revision deadline" as const },
    ];
    for (const { value, kind } of records) {
      const date = dateOnly(value);
      if (!date) continue;
      deadlines.push({ id: `${kind}-${submission.id}`, date, title: submission.journal_name, subtitle: submission.project.title, kind, completed, href: `/submissions#submission-${submission.id}` });
    }
  }

  for (const task of tasks) {
    const date = dateOnly(task.due_at);
    if (!date) continue;
    const completed = task.status === "done" || Boolean(task.submission.project.archived_at || task.submission.project.status === "archived");
    deadlines.push({ id: `Revision task-${task.id}`, date, title: task.title, subtitle: `${task.submission.project.title} · ${task.submission.journal_name}`, kind: "Revision task", completed, href: `/reviewer-assistant#task-${task.id}` });
  }

  const upcomingDeadlines = deadlines
    .map((item) => ({ ...item, bucket: classifyDeadline(item.date, today, item.completed) }))
    .filter((item) => item.bucket === "today" || item.bucket === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title))
    .slice(0, 3);

  return {
    activeManuscriptCount: activeManuscripts.length,
    inReviewSubmissionCount: submissions.filter((item) => item.status === "under_review" && !item.project.archived_at && item.project.status !== "archived").length,
    openTaskCount: tasks.filter((item) => item.status === "open" && !item.submission.project.archived_at && item.submission.project.status !== "archived").length,
    recentManuscripts: activeManuscripts.slice(0, 3),
    upcomingDeadlines,
  };
}

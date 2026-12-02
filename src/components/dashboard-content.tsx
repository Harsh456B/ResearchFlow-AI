"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { buildDashboardData, type DashboardData, type DashboardManuscript, type DashboardSubmission, type DashboardTask } from "@/lib/dashboard";
import { localDateKey } from "@/lib/deadlines";

type Payload = { manuscripts: DashboardManuscript[]; submissions: DashboardSubmission[]; tasks: DashboardTask[] };
const errorMessage = async (response: Response) => (await response.json().catch(() => ({}))).error ?? "Could not load dashboard records.";
const dateLabel = (value: string) => { const [year, month, day] = value.split("-").map(Number); return new Date(year, month - 1, day, 12).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }); };
const manuscriptStatus: Record<string, { label: string; tone: string }> = { idea: { label: "Idea", tone: "gray" }, drafting: { label: "Drafting", tone: "gray" }, ready_to_submit: { label: "Ready to submit", tone: "blue" }, archived: { label: "Archived", tone: "gray" } };
const paperTone = ["lavender", "peach", "mint"];

export function DashboardContent() {
  const [payload, setPayload] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [localizedDayLabel, setLocalizedDayLabel] = useState<string | null>(null);
  const today = localDateKey(new Date());
  const data: DashboardData | null = useMemo(() => payload ? buildDashboardData(payload.manuscripts, payload.submissions, payload.tasks, today) : null, [payload, today]);
  const fetchDashboard = useCallback(async () => {
    const response = await fetch("/api/dashboard", { cache: "no-store" });
    if (!response.ok) throw new Error(await errorMessage(response));
    return await response.json() as Payload;
  }, []);
  const load = async () => {
    setLoading(true); setError("");
    try { setPayload(await fetchDashboard()); }
    catch (reason) { setPayload(null); setError(reason instanceof Error ? reason.message : "Could not load dashboard records."); }
    finally { setLoading(false); }
  };
  useEffect(() => {
    let active = true;
    void fetchDashboard().then((result) => { if (active) setPayload(result); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load dashboard records."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [fetchDashboard]);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setLocalizedDayLabel(new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }));
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return <>
    <section className="welcome-row"><div><div className="eyebrow"><span className="live-dot" /> TODAY{localizedDayLabel ? ` · ${localizedDayLabel.toUpperCase()}` : ""}</div><h1>Research dashboard <span className="wave" aria-hidden="true">✳</span></h1><p className="welcome-sub">Here’s what’s happening across your research today.</p></div><Link className="primary-button" href="/manuscripts/new"><span aria-hidden="true">＋</span> New manuscript</Link></section>
    {error && <div className="error-message" role="alert">{error} <button className="secondary-button" type="button" onClick={() => void load()}>Retry</button></div>}
    <section className="stats-grid" aria-label="Research overview" aria-busy={loading}>
      <article className="stat-card"><div className="stat-top"><span>Active manuscripts</span><span className="stat-symbol purple" aria-hidden="true">▤</span></div><div className="stat-number">{loading || error ? "—" : data?.activeManuscriptCount ?? 0}</div><div className="stat-foot">Not archived</div></article>
      <article className="stat-card"><div className="stat-top"><span>Under review submissions</span><span className="stat-symbol blue" aria-hidden="true">◉</span></div><div className="stat-number">{loading || error ? "—" : data?.inReviewSubmissionCount ?? 0}</div><div className="stat-foot">Status: Under review</div></article>
      <article className="stat-card"><div className="stat-top"><span>Open revision tasks</span><span className="stat-symbol orange" aria-hidden="true">⚒</span></div><div className="stat-number">{loading || error ? "—" : data?.openTaskCount ?? 0}</div><div className="stat-foot">Status: Open</div></article>
      <article className="stat-card deadline-stat"><div className="stat-top"><span>Next deadline</span><span className="stat-symbol rose" aria-hidden="true">◷</span></div><div className="stat-number date-number">{loading || error ? "—" : data?.upcomingDeadlines[0] ? dateLabel(data.upcomingDeadlines[0].date) : "None"}</div><div className="stat-foot">{loading ? "Loading deadlines…" : error ? "Deadline data unavailable" : data?.upcomingDeadlines[0]?.title ?? "No upcoming deadlines"}</div></article>
    </section>

    {loading && <div className="empty-panel dashboard-state" role="status">Loading your manuscripts and deadlines…</div>}
    {!loading && !error && data && <section className="content-grid">
      <div className="panel manuscripts-panel"><div className="panel-heading"><div><h2>Recent manuscripts</h2><p>Your latest active manuscript records.</p></div><Link href="/manuscripts" className="text-link">View all <span>→</span></Link></div>
        {data.recentManuscripts.length === 0 ? <div className="dashboard-empty">No active manuscripts yet. <Link href="/manuscripts/new">Create a manuscript →</Link></div> : <div className="table-wrap"><table><thead><tr><th>MANUSCRIPT</th><th>STATUS</th><th>UPDATED</th></tr></thead><tbody>{data.recentManuscripts.map((paper, index) => { const status = manuscriptStatus[paper.status] ?? { label: paper.status.replaceAll("_", " "), tone: "gray" }; return <tr key={paper.id}><td><div className="paper-cell"><span className={`paper-icon ${paperTone[index % paperTone.length]}`} aria-hidden="true">{paper.title.slice(0, 2).toUpperCase()}</span><span className="paper-info"><Link href={`/manuscripts/${paper.id}`}><strong>{paper.title}</strong></Link></span></div></td><td><span className={`status-pill ${status.tone}`}><i />{status.label}</span></td><td><span className="date-cell">{new Date(paper.updated_at).toLocaleDateString()}</span></td></tr>; })}</tbody></table></div>}
        <div className="table-footer"><span>Showing <strong>{data.recentManuscripts.length}</strong> of <strong>{data.activeManuscriptCount}</strong> active manuscripts</span><Link href="/manuscripts">See all manuscripts <span>→</span></Link></div>
      </div>
      <aside className="right-column">
        <div className="panel activity-panel"><div className="panel-heading compact"><div><h2>Coming up</h2><p>Today and the next upcoming deadlines.</p></div><Link href="/deadlines" className="small-link">All <span>→</span></Link></div>
          {data.upcomingDeadlines.length === 0 ? <div className="dashboard-empty">No upcoming deadlines.</div> : data.upcomingDeadlines.map((item) => <Link className="agenda dashboard-agenda" href={item.href} key={item.id}><span className={`day-date ${item.bucket === "today" ? "today" : ""}`}>{dateLabel(item.date)}</span><span className="agenda-entry"><span className={`agenda-dot ${item.kind === "Expected decision" ? "lavender-dot" : item.kind === "Revision task" ? "green-dot" : "orange-dot"}`} /><span><strong>{item.kind}: {item.title}</strong><small>{item.subtitle}</small></span></span></Link>)}
        </div>
        <div className="assistant-card"><div className="assistant-orb">✳</div><div className="assistant-label">RESEARCHFLOW AI</div><h3>Turn feedback into<br />a clear next step.</h3><p>Draft revision tasks from reviewer comments, ready for your review.</p><Link href="/reviewer-assistant" className="assistant-link">Explore assistant <span>→</span></Link><span className="assistant-decoration" aria-hidden="true">✳</span></div>
      </aside>
    </section>}
    <footer className="dashboard-footer"><span>✦ &nbsp;Small steps make meaningful research.</span><span>{loading ? "Loading workspace" : error ? "Workspace unavailable" : "Live workspace"} <i className={error ? "error" : ""} /></span></footer>
  </>;
}

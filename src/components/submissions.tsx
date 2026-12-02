"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { submissionFieldsSchema, submissionStatuses } from "@/lib/schemas/submission";

type Project = { id: string; title: string };
type Submission = { id: string; project_id: string; journal_name: string; status: typeof submissionStatuses[number]; submitted_at: string | null; decision_due_at: string | null; decision_at: string | null; revision_due_at: string | null; version_label: string | null; created_at: string; updated_at: string; project: Project };
type Fields = { projectId: string; journalName: string; version: string; status: typeof submissionStatuses[number]; submittedAt: string; decisionAt: string; expectedDecisionAt: string; revisionDeadline: string };
const statusLabels: Record<Fields["status"], string> = { planned: "Planned", submitted: "Submitted", under_review: "Under review", revision_requested: "Revision requested", accepted: "Accepted", rejected: "Rejected", withdrawn: "Withdrawn" };
const stages: Fields["status"][] = ["planned", "submitted", "under_review", "revision_requested"];
const emptyFields = (projectId = ""): Fields => ({ projectId, journalName: "", version: "", status: "planned", submittedAt: "", decisionAt: "", expectedDecisionAt: "", revisionDeadline: "" });
const dateValue = (value: string | null) => value ? value.slice(0, 10) : "";
const formatDate = (value: string | null) => {
  const date = dateValue(value);
  if (!date) return "Not set";
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day, 12).toLocaleDateString();
};
async function responseError(response: Response) { const body = await response.json().catch(() => ({})); return typeof body.error === "string" ? body.error : "Something went wrong. Please try again."; }

function fieldsFrom(item: Submission): Fields {
  return { projectId: item.project_id, journalName: item.journal_name, version: item.version_label ?? "", status: item.status, submittedAt: dateValue(item.submitted_at), decisionAt: dateValue(item.decision_at), expectedDecisionAt: dateValue(item.decision_due_at), revisionDeadline: dateValue(item.revision_due_at) };
}

function Workflow({ status }: { status: Fields["status"] }) {
  const activeIndex = stages.indexOf(status);
  const completedIndex = activeIndex < 0 ? stages.length : activeIndex;
  const terminal = activeIndex < 0 ? status : null;
  return <div className="submission-workflow" aria-label={`Submission workflow: ${statusLabels[status]}`}>
    <ol>{stages.map((stage, index) => <li key={stage} className={index < completedIndex ? "complete" : index === activeIndex ? "current" : ""} aria-current={index === activeIndex ? "step" : undefined}><span aria-hidden="true">{index < completedIndex ? "✓" : index + 1}</span><small>{statusLabels[stage]}</small></li>)}</ol>
    {terminal && <span className={`submission-terminal ${terminal}`}><span aria-hidden="true">●</span> {statusLabels[terminal]}</span>}
  </div>;
}

export function SubmissionManager() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("updated");
  const [direction, setDirection] = useState("desc");
  const [fields, setFields] = useState<Fields>(emptyFields());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const sequence = useRef(0);

  const load = useCallback(async () => {
    const id = ++sequence.current;
    setLoading(true); setError("");
    const params = new URLSearchParams({ search, projectId, status, sort, direction });
    try {
      const response = await fetch(`/api/submissions?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json();
      if (id === sequence.current) setSubmissions(body.submissions);
    } catch (reason) { if (id === sequence.current) setError(reason instanceof Error ? reason.message : "Could not load submissions."); }
    finally { if (id === sequence.current) setLoading(false); }
  }, [search, projectId, status, sort, direction]);

  useEffect(() => {
    let active = true;
    void fetch("/api/manuscripts?archived=include", { cache: "no-store" }).then(async (response) => { if (!response.ok) throw new Error(await responseError(response)); return response.json(); }).then((body) => { if (active) setProjects(body.manuscripts.map(({ id, title }: Project) => ({ id, title }))); }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load manuscripts."); });
    return () => { active = false; };
  }, []);
  useEffect(() => { const timer = setTimeout(() => void load(), search ? 250 : 0); return () => clearTimeout(timer); }, [load, search]);

  function startCreate() { setEditingId(null); setFields(emptyFields(projectId !== "all" ? projectId : projects[0]?.id ?? "")); setError(""); setSuccess(""); setShowForm(true); }
  function startEdit(item: Submission) { setEditingId(item.id); setFields(fieldsFrom(item)); setError(""); setSuccess(""); setShowForm(true); }
  function setField<K extends keyof Fields>(key: K, value: Fields[K]) { setFields((current) => ({ ...current, [key]: value })); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSuccess("");
    const parsed = submissionFieldsSchema.safeParse({ ...fields, version: fields.version || null, submittedAt: fields.submittedAt || null, decisionAt: fields.decisionAt || null, expectedDecisionAt: fields.expectedDecisionAt || null, revisionDeadline: fields.revisionDeadline || null });
    if (!parsed.success) { setError(parsed.error.issues[0]?.message ?? "Check the submission details."); return; }
    setSaving(true);
    try {
      const response = await fetch(editingId ? `/api/submissions/${editingId}` : "/api/submissions", { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data) });
      if (!response.ok) throw new Error(await responseError(response));
      setSuccess(editingId ? "Submission updated." : "Submission added."); setShowForm(false); setEditingId(null); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save submission."); }
    finally { setSaving(false); }
  }

  async function remove(item: Submission) {
    if (!window.confirm(`Delete the ${item.journal_name} submission for ${item.project.title}? Linked reviewer comments and revision tasks will also be deleted.`)) return;
    setError(""); setSuccess("");
    try { const response = await fetch(`/api/submissions/${item.id}`, { method: "DELETE" }); if (!response.ok) throw new Error(await responseError(response)); setSuccess("Submission deleted."); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete submission."); }
  }

  return <>
    <div className="section-heading section-heading-row"><div><div className="eyebrow">RESEARCHFLOW WORKSPACE</div><h1>Submissions</h1><p>Track each journal attempt, status, and decision milestone.</p></div><button type="button" className="primary-button" onClick={startCreate} disabled={projects.length === 0}>＋ Add submission</button></div>
    {success && <p className="success-message" role="status">{success}</p>}{error && <p className="error-message" role="alert">{error} <button type="button" className="inline-button" onClick={() => void load()}>Try again</button></p>}
    <div className="submission-toolbar">
      <label className="submission-search">Search journal or version<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search submissions" /></label>
      <label>Manuscript<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="all">All manuscripts</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</select></label>
      <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{submissionStatuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</select></label>
      <label>Sort by<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="updated">Recently updated</option><option value="journal">Journal</option><option value="status">Status</option><option value="submitted">Submission date</option><option value="expected">Expected decision</option><option value="decision">Decision date</option><option value="revision">Revision deadline</option></select></label>
      <label>Order<select value={direction} onChange={(event) => setDirection(event.target.value)}><option value="desc">Newest / descending</option><option value="asc">Oldest / ascending</option></select></label>
    </div>
    {showForm && <section className="panel editor-panel submission-editor"><div className="panel-heading"><div><h2>{editingId ? "Edit submission" : "Add submission"}</h2><p>Record the journal, manuscript version, status, and dates.</p></div></div>
      <form className="submission-form" onSubmit={submit}>
        <label>Manuscript<select required value={fields.projectId} onChange={(event) => setField("projectId", event.target.value)}><option value="" disabled>Select a manuscript</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.title}</option>)}</select></label>
        <div className="submission-fields-grid"><label>Journal name<input required maxLength={300} value={fields.journalName} onChange={(event) => setField("journalName", event.target.value)} /></label><label>Manuscript version<input maxLength={100} value={fields.version} onChange={(event) => setField("version", event.target.value)} placeholder="e.g. v1.0" /></label><label>Status<select value={fields.status} onChange={(event) => setField("status", event.target.value as Fields["status"])}>{submissionStatuses.map((value) => <option key={value} value={value}>{statusLabels[value]}</option>)}</select></label>
          <label>Submission date<input type="date" value={fields.submittedAt} onChange={(event) => setField("submittedAt", event.target.value)} /></label><label>Expected decision date<input type="date" value={fields.expectedDecisionAt} onChange={(event) => setField("expectedDecisionAt", event.target.value)} /></label><label>Decision date<input type="date" value={fields.decisionAt} onChange={(event) => setField("decisionAt", event.target.value)} /></label><label>Revision deadline<input type="date" value={fields.revisionDeadline} onChange={(event) => setField("revisionDeadline", event.target.value)} /></label>
        </div>
        <div className="form-actions"><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add submission"}</button><button className="secondary-button" type="button" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button></div>
      </form>
    </section>}
    {projects.length === 0 && !loading && <div className="empty-panel"><h2>Add a manuscript first</h2><p>Journal submissions must be linked to one of your manuscripts.</p></div>}
    {loading ? <div className="empty-panel" role="status">Loading submissions…</div> : submissions.length === 0 && projects.length > 0 ? <div className="empty-panel"><span className="empty-icon" aria-hidden="true">＋</span><h2>{search || projectId !== "all" || status !== "all" ? "No matching submissions" : "No submissions yet"}</h2><p>{search || projectId !== "all" || status !== "all" ? "Adjust the search or filters to see more records." : "Add a journal submission to start tracking its workflow."}</p></div> : <div className="submission-list">{submissions.map((item) => <article id={`submission-${item.id}`} className="submission-card" key={item.id}>
      <header><div><h2>{item.journal_name}</h2><p>{item.project.title}{item.version_label ? ` · ${item.version_label}` : ""}</p></div><span className={`submission-status ${item.status}`}>{statusLabels[item.status]}</span></header>
      <Workflow status={item.status} />
      <dl className="submission-dates">{[["Submitted", item.submitted_at], ["Expected decision", item.decision_due_at], ["Decision", item.decision_at], ["Revision deadline", item.revision_due_at]].map(([label, value]) => <div key={label as string}><dt>{label}</dt><dd>{formatDate(value as string | null)}</dd></div>)}</dl>
      <div className="submission-actions"><button className="secondary-button" type="button" onClick={() => startEdit(item)}>Edit</button><button className="danger-button" type="button" onClick={() => void remove(item)}>Delete</button></div>
    </article>)}</div>}
    {!loading && projects.length > 0 && <p className="list-count" aria-live="polite">{submissions.length} submission{submissions.length === 1 ? "" : "s"}</p>}
  </>;
}

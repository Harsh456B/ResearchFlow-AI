"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { TaskDraft } from "@/lib/schemas/reviewer";

type Project = { id: string; title: string };
type Submission = { id: string; project_id: string; journal_name: string; project: Project };
type Comment = { id: string; submission_id: string; round_label: string | null; reviewer_label: string | null; body: string; received_at: string; submission: { id: string; journal_name: string; project_id: string; project: Project } };
type Task = { id: string; submission_id: string; reviewer_comment_id: string | null; title: string; details: string | null; status: "open" | "done"; due_at: string | null; source: "manual" | "ai_draft"; submission: { id: string; journal_name: string; project_id: string; project: Project } };
type Draft = TaskDraft & { dueAt: string };
const errorMessage = async (response: Response) => { try { return (await response.json()).error ?? "Request failed."; } catch { return "Request failed."; } };
const dateInput = (value: string | null) => value ? value.slice(0, 10) : "";
const showDate = (value: string | null) => value ? new Date(value).toLocaleDateString() : "No deadline";

export function ReviewerAssistant({ provider }: { provider: "openai" | "groq" }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [projectId, setProjectId] = useState("");
  const [comments, setComments] = useState<Comment[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submissionId, setSubmissionId] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [round, setRound] = useState("");
  const [reviewer, setReviewer] = useState("");
  const [editingCommentId, setEditingCommentId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft[]>>({});
  const [consentId, setConsentId] = useState("");
  const [generatingId, setGeneratingId] = useState("");
  const [taskForm, setTaskForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDetails, setTaskDetails] = useState("");
  const [taskDueAt, setTaskDueAt] = useState("");
  const [taskSubmissionId, setTaskSubmissionId] = useState("");
  const [taskCommentId, setTaskCommentId] = useState("");
  const [taskStatusFilter, setTaskStatusFilter] = useState("all");

  const loadBase = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [projectResponse, submissionResponse] = await Promise.all([fetch("/api/manuscripts?archived=exclude"), fetch("/api/submissions?projectId=all&status=all&sort=updated&direction=desc")]);
      if (!projectResponse.ok) throw new Error(await errorMessage(projectResponse));
      if (!submissionResponse.ok) throw new Error(await errorMessage(submissionResponse));
      const projectBody = await projectResponse.json(); const submissionBody = await submissionResponse.json();
      setProjects(projectBody.manuscripts); setSubmissions(submissionBody.submissions);
      setProjectId((current) => current || projectBody.manuscripts[0]?.id || "");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load reviewer workspace."); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = setTimeout(() => { void loadBase(); }, 0); return () => clearTimeout(timer); }, [loadBase]);

  const projectSubmissions = useMemo(() => submissions.filter((item) => item.project_id === projectId), [submissions, projectId]);
  useEffect(() => {
    if (!projectId) return;
    let active = true;
    void Promise.all([fetch(`/api/reviewer-comments?projectId=${encodeURIComponent(projectId)}`), fetch(`/api/projects/${projectId}/revision-tasks?status=all`)]).then(async ([commentResponse, taskResponse]) => {
      if (!commentResponse.ok) throw new Error(await errorMessage(commentResponse));
      if (!taskResponse.ok) throw new Error(await errorMessage(taskResponse));
      const commentBody = await commentResponse.json(); const taskBody = await taskResponse.json();
      if (active) { setComments(commentBody.comments); setTasks(taskBody.tasks); setSubmissionId((current) => projectSubmissions.some((item) => item.id === current) ? current : projectSubmissions[0]?.id ?? ""); setTaskSubmissionId((current) => projectSubmissions.some((item) => item.id === current) ? current : projectSubmissions[0]?.id ?? ""); }
    }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load comments and tasks."); });
    return () => { active = false; };
  }, [projectId, projectSubmissions]);

  async function saveComment(event: FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      const url = editingCommentId ? `/api/reviewer-comments/${editingCommentId}` : `/api/projects/${projectId}/reviewer-comments`;
      const response = await fetch(url, { method: editingCommentId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(editingCommentId ? { body: commentBody, roundLabel: round || null, reviewerLabel: reviewer || null } : { submissionId, body: commentBody, roundLabel: round || null, reviewerLabel: reviewer || null }) });
      if (!response.ok) throw new Error(await errorMessage(response));
      setCommentBody(""); setRound(""); setReviewer(""); setEditingCommentId(""); setNotice(editingCommentId ? "Reviewer comment updated." : "Reviewer comment saved."); await reloadSelected();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save reviewer comment."); }
  }

  async function reloadSelected() {
    if (!projectId) return;
    const [commentResponse, taskResponse] = await Promise.all([fetch(`/api/reviewer-comments?projectId=${encodeURIComponent(projectId)}`), fetch(`/api/projects/${projectId}/revision-tasks?status=all`)]);
    if (commentResponse.ok) setComments((await commentResponse.json()).comments);
    if (taskResponse.ok) setTasks((await taskResponse.json()).tasks);
  }

  async function removeComment(comment: Comment) {
    if (!window.confirm("Delete this reviewer comment? Linked tasks keep their text and clear the comment link.")) return;
    const response = await fetch(`/api/reviewer-comments/${comment.id}`, { method: "DELETE" });
    if (!response.ok) { setError(await errorMessage(response)); return; }
    setDrafts((current) => { const next = { ...current }; delete next[comment.id]; return next; }); await reloadSelected();
  }

  async function generate(comment: Comment) {
    if (consentId !== comment.id) { setError("Opt in for this request before sending the selected comment."); return; }
    setGeneratingId(comment.id); setError(""); setNotice(""); setDrafts((current) => ({ ...current, [comment.id]: [] }));
    try {
      const response = await fetch(`/api/reviewer-comments/${comment.id}/draft-tasks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ optedIn: true }) });
      if (!response.ok) throw new Error(await errorMessage(response));
      const body = await response.json();
      setDrafts((current) => ({ ...current, [comment.id]: body.tasks.map((task: TaskDraft) => ({ ...task, dueAt: "" })) })); setNotice(body.label);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "AI is unavailable. You can add tasks manually."); }
    finally { setGeneratingId(""); setConsentId(""); }
  }

  async function acceptDraft(comment: Comment, index: number) {
    const draft = drafts[comment.id]?.[index]; if (!draft) return;
    const response = await fetch(`/api/projects/${projectId}/revision-tasks`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ submissionId: comment.submission_id, reviewerCommentId: comment.id, title: draft.title, details: draft.details, dueAt: draft.dueAt || null, source: "ai_draft" }) });
    if (!response.ok) { setError(await errorMessage(response)); return; }
    setDrafts((current) => ({ ...current, [comment.id]: current[comment.id].filter((_, itemIndex) => itemIndex !== index) })); setNotice("Reviewed task saved."); await reloadSelected();
  }

  function startTask(task?: Task) {
    setEditingTaskId(task?.id ?? ""); setTaskTitle(task?.title ?? ""); setTaskDetails(task?.details ?? ""); setTaskDueAt(dateInput(task?.due_at ?? null)); setTaskSubmissionId(task?.submission_id ?? projectSubmissions[0]?.id ?? ""); setTaskCommentId(task?.reviewer_comment_id ?? ""); setTaskForm(true);
  }

  async function saveTask(event: FormEvent) {
    event.preventDefault(); setError("");
    const body = { title: taskTitle, details: taskDetails || null, dueAt: taskDueAt || null, ...(editingTaskId ? {} : { submissionId: taskSubmissionId, reviewerCommentId: taskCommentId || null, source: "manual" }) };
    const response = await fetch(editingTaskId ? `/api/revision-tasks/${editingTaskId}` : `/api/projects/${projectId}/revision-tasks`, { method: editingTaskId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!response.ok) { setError(await errorMessage(response)); return; }
    setTaskForm(false); setNotice(editingTaskId ? "Revision task updated." : "Manual revision task saved."); await reloadSelected();
  }

  async function updateTask(task: Task, update: { status?: "open" | "done" }) {
    const response = await fetch(`/api/revision-tasks/${task.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(update) });
    if (!response.ok) { setError(await errorMessage(response)); return; } await reloadSelected();
  }

  async function removeTask(task: Task) {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    const response = await fetch(`/api/revision-tasks/${task.id}`, { method: "DELETE" });
    if (!response.ok) { setError(await errorMessage(response)); return; } await reloadSelected();
  }

  return <>
    <div className="section-heading section-heading-row"><div><div className="eyebrow">RESEARCHFLOW WORKSPACE</div><h1>AI Reviewer Assistant</h1><p>Keep reviewer feedback and turn selected comments into reviewable next steps.</p></div><button type="button" className="primary-button" onClick={() => startTask()} disabled={!projectId || projectSubmissions.length === 0}>＋ Add task</button></div>
    {notice && <p className="success-message" role="status">{notice}</p>}{error && <p className="error-message" role="alert">{error} Manual task entry remains available.</p>}
    <div className="reviewer-toolbar"><label>Manuscript<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="">Select manuscript</option>{projects.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label></div>
    <section className="panel reviewer-privacy"><strong>AI draft privacy and review</strong>{provider === "groq" ? <p>Only the reviewer comment you select is sent to Groq for this request; no manuscript, other comments, reviewer label, or account details are included. Groq says inference inputs and outputs are not retained by default, but may be temporarily logged for reliability or abuse investigation for up to 30 days unless longer retention is legally required. Usage metadata is retained and does not include the comment. <a href="https://console.groq.com/docs/your-data" target="_blank" rel="noreferrer">Review Groq data controls</a> and your organization’s terms before sending confidential feedback. The draft stays temporary in ResearchFlow until you accept it. Manual task entry is always available.</p> : <p>Only the reviewer comment you select is sent to OpenAI for this request; no manuscript, other comments, reviewer label, or account details are included. The request uses Responses API storage disabled. OpenAI says API data is not used for model training by default; its default abuse monitoring may retain request content for up to 30 days, with legal and safety exceptions. <a href="https://developers.openai.com/api/docs/guides/your-data" target="_blank" rel="noreferrer">Review OpenAI data controls</a> and your organization’s terms before sending confidential feedback. The draft stays temporary in ResearchFlow until you accept it. Manual task entry is always available.</p>}</section>
    {taskForm && <section className="panel reviewer-editor"><h2>{editingTaskId ? "Edit revision task" : "Add a manual revision task"}</h2><form className="reviewer-form" onSubmit={saveTask}>
      {!editingTaskId && <><label>Submission<select required value={taskSubmissionId} onChange={(event) => setTaskSubmissionId(event.target.value)}>{projectSubmissions.map((item) => <option key={item.id} value={item.id}>{item.journal_name}</option>)}</select></label><label>Related comment (optional)<select value={taskCommentId} onChange={(event) => setTaskCommentId(event.target.value)}><option value="">None</option>{comments.filter((item) => item.submission_id === taskSubmissionId).map((item) => <option key={item.id} value={item.id}>{item.body.slice(0, 90)}</option>)}</select></label></>}
      <label>Task title<input required maxLength={500} value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} /></label><label>Action details<textarea rows={3} maxLength={10_000} value={taskDetails} onChange={(event) => setTaskDetails(event.target.value)} /></label><label>Deadline<input type="date" value={taskDueAt} onChange={(event) => setTaskDueAt(event.target.value)} /></label><div className="form-actions"><button className="primary-button" type="submit">Save task</button><button className="secondary-button" type="button" onClick={() => setTaskForm(false)}>Cancel</button></div>
    </form></section>}
    <section className="reviewer-section"><div className="reviewer-section-heading"><div><h2>Reviewer comments</h2><p>Save comments against a submission; edit or remove them at any time.</p></div><button className="secondary-button" type="button" onClick={() => { setEditingCommentId(""); setCommentBody(""); setRound(""); setReviewer(""); }} aria-expanded="true">Add comment</button></div>
      <form className="panel reviewer-editor reviewer-comment-form" onSubmit={saveComment}>
        <h3>{editingCommentId ? "Edit reviewer comment" : "Record reviewer comment"}</h3>
        {!editingCommentId && <label>Submission<select required value={submissionId} onChange={(event) => setSubmissionId(event.target.value)}><option value="" disabled>Select a submission</option>{projectSubmissions.map((item) => <option key={item.id} value={item.id}>{item.journal_name}</option>)}</select></label>}
        <div className="reviewer-inline-fields"><label>Review round<input maxLength={100} value={round} onChange={(event) => setRound(event.target.value)} placeholder="e.g. Round 1" /></label><label>Reviewer label (optional)<input maxLength={100} value={reviewer} onChange={(event) => setReviewer(event.target.value)} placeholder="e.g. Reviewer 2" /></label></div>
        <label>Comment<textarea required rows={4} maxLength={20_000} value={commentBody} onChange={(event) => setCommentBody(event.target.value)} placeholder="Enter the selected reviewer feedback" /></label>
        <div className="form-actions"><button type="submit" className="primary-button">{editingCommentId ? "Save comment" : "Save comment"}</button>{editingCommentId && <button type="button" className="secondary-button" onClick={() => { setEditingCommentId(""); setCommentBody(""); }}>Cancel edit</button>}</div>
      </form>
      {loading ? <div className="empty-panel" role="status">Loading reviewer workspace…</div> : projectSubmissions.length === 0 ? <div className="empty-panel"><h3>Add a submission first</h3><p>Reviewer comments are attached to a journal submission.</p></div> : comments.length === 0 ? <div className="empty-panel"><h3>No reviewer comments yet</h3><p>Record feedback above. You can create revision tasks manually at any time.</p></div> : <div className="reviewer-comment-list">{comments.map((comment) => <article className="panel reviewer-comment-card" key={comment.id}>
        <header><div><h3>{comment.submission.journal_name}{comment.round_label ? ` · ${comment.round_label}` : ""}</h3><p>{comment.submission.project.title}{comment.reviewer_label ? ` · ${comment.reviewer_label}` : ""}</p></div><div className="reviewer-card-actions"><button className="secondary-button" type="button" onClick={() => { setEditingCommentId(comment.id); setCommentBody(comment.body); setRound(comment.round_label ?? ""); setReviewer(comment.reviewer_label ?? ""); }}>Edit</button><button className="danger-button" type="button" onClick={() => void removeComment(comment)}>Delete</button></div></header>
        <p className="reviewer-comment-body">{comment.body}</p><div className="reviewer-ai-controls"><label className="reviewer-consent"><input type="checkbox" checked={consentId === comment.id} onChange={(event) => setConsentId(event.target.checked ? comment.id : "")} /> I choose to send this selected comment to {provider === "groq" ? "Groq" : "OpenAI"} to draft tasks.</label><button className="secondary-button" type="button" disabled={generatingId === comment.id || consentId !== comment.id} onClick={() => void generate(comment)}>{generatingId === comment.id ? "Drafting…" : "Draft tasks with AI"}</button></div>
        {drafts[comment.id]?.map((draft, index) => <div className="reviewer-draft" key={`${comment.id}-${index}`}><span className="demo-tag">AI draft · review before saving</span><label>Title<input value={draft.title} maxLength={500} onChange={(event) => setDrafts((current) => ({ ...current, [comment.id]: current[comment.id].map((item, i) => i === index ? { ...item, title: event.target.value } : item) }))} /></label><label>Action details<textarea rows={2} value={draft.details} onChange={(event) => setDrafts((current) => ({ ...current, [comment.id]: current[comment.id].map((item, i) => i === index ? { ...item, details: event.target.value } : item) }))} /></label><label>Deadline<input type="date" value={draft.dueAt} onChange={(event) => setDrafts((current) => ({ ...current, [comment.id]: current[comment.id].map((item, i) => i === index ? { ...item, dueAt: event.target.value } : item) }))} /></label><div className="form-actions"><button type="button" className="primary-button" onClick={() => void acceptDraft(comment, index)}>Review and accept task</button><button type="button" className="secondary-button" onClick={() => setDrafts((current) => ({ ...current, [comment.id]: current[comment.id].filter((_, i) => i !== index) }))}>Discard</button></div></div>)}
      </article>)}</div>}
    </section>
    <section className="reviewer-section"><div className="reviewer-section-heading"><div><h2>Revision tasks</h2><p>Set deadlines and mark work complete. Open tasks stay linked to their submission.</p></div><label className="reviewer-task-filter">Status<select value={taskStatusFilter} onChange={(event) => setTaskStatusFilter(event.target.value)}><option value="all">All tasks</option><option value="open">Open</option><option value="done">Done</option></select></label></div>
      {tasks.filter((item) => taskStatusFilter === "all" || item.status === taskStatusFilter).length === 0 && !loading ? <div className="empty-panel"><h3>{tasks.length ? "No tasks in this status" : "No revision tasks yet"}</h3><p>Add one manually or generate drafts from a selected comment.</p></div> : <div className="reviewer-task-list">{tasks.filter((item) => taskStatusFilter === "all" || item.status === taskStatusFilter).map((task) => <article id={`task-${task.id}`} className={`reviewer-task-card ${task.status}`} key={task.id}><div><span className={`task-state ${task.status}`}>{task.status === "done" ? "Complete" : "Open"}</span><h3>{task.title}</h3><p>{task.details || "No action details."}</p><small>{task.submission.journal_name} · {task.source === "ai_draft" ? "Accepted AI draft" : "Manual"} · Due {showDate(task.due_at)}</small></div><div className="reviewer-card-actions"><button className="secondary-button" type="button" onClick={() => void updateTask(task, { status: task.status === "done" ? "open" : "done" })}>{task.status === "done" ? "Reopen" : "Mark done"}</button><button className="secondary-button" type="button" onClick={() => startTask(task)}>Edit</button><button className="danger-button" type="button" onClick={() => void removeTask(task)}>Delete</button></div></article>)}</div>}
    </section>
  </>;
}

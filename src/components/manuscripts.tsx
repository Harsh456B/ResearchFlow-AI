"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

type Manuscript = { id: string; title: string; description: string | null; status: string; archived_at: string | null; created_at: string; updated_at: string };
const labels: Record<string, string> = { idea: "Idea", drafting: "Drafting", ready_to_submit: "Ready to submit", archived: "Archived" };

async function responseError(response: Response) {
  const body = await response.json().catch(() => ({}));
  return typeof body.error === "string" ? body.error : "Something went wrong. Please try again.";
}

export function ManuscriptList({ createOnLoad = false }: { createOnLoad?: boolean }) {
  const [items, setItems] = useState<Manuscript[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [archived, setArchived] = useState("exclude");
  const [sort, setSort] = useState("updated");
  const [direction, setDirection] = useState("desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true); setError("");
    const params = new URLSearchParams({ search, status, archived, sort, direction });
    try {
      const response = await fetch(`/api/manuscripts?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json();
      if (requestId === latestRequest.current) setItems(body.manuscripts);
    } catch (reason) {
      if (requestId === latestRequest.current) setError(reason instanceof Error ? reason.message : "Could not load manuscripts.");
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [search, status, archived, sort, direction]);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, search ? 250 : 0); return () => clearTimeout(timer); }, [load, search]);

  async function toggleArchive(item: Manuscript) {
    try { const response = await fetch(`/api/manuscripts/${item.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ archived: !item.archived_at }) }); if (!response.ok) throw new Error(await responseError(response)); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update manuscript."); }
  }
  async function remove(item: Manuscript) {
    if (!window.confirm(`Delete “${item.title}”? This also deletes its linked submissions and related records.`)) return;
    try { const response = await fetch(`/api/manuscripts/${item.id}`, { method: "DELETE" }); if (!response.ok) throw new Error(await responseError(response)); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete manuscript."); }
  }

  return <>
    {createOnLoad && <p className="success-message" role="status">Your manuscript has been created.</p>}
    <div className="manuscript-toolbar">
      <label className="manuscript-search">Search manuscripts<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles" /></label>
      <label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label>Records<select value={archived} onChange={(event) => setArchived(event.target.value)}><option value="exclude">Active</option><option value="only">Archived</option><option value="include">All</option></select></label>
      <label>Sort by<select value={sort} onChange={(event) => setSort(event.target.value)}><option value="updated">Recently updated</option><option value="created">Date created</option><option value="title">Title</option><option value="status">Status</option></select></label>
      <label>Order<select value={direction} onChange={(event) => setDirection(event.target.value)}><option value="desc">Descending</option><option value="asc">Ascending</option></select></label>
    </div>
    {error && <p className="error-message" role="alert">{error} <button type="button" className="inline-button" onClick={() => void load()}>Try again</button></p>}
    {loading ? <div className="empty-panel" role="status">Loading manuscripts…</div> : items.length === 0 ? <div className="empty-panel"><span className="empty-icon" aria-hidden="true">＋</span><h2>{search || status !== "all" || archived === "only" ? "No matching manuscripts" : "Start with a manuscript"}</h2><p>{search || status !== "all" ? "Adjust your search or filters to see more records." : "Add a manuscript to keep your research work organized."}</p>{!search && status === "all" && <Link className="primary-button" href="/manuscripts/new">New manuscript</Link>}</div> : <div className="manuscript-list">{items.map((item) => <article className="manuscript-card" key={item.id}>
      <div className="manuscript-card-main"><Link href={`/manuscripts/${item.id}`} className="manuscript-title">{item.title}</Link><p>{item.description || "No description added."}</p><div className="manuscript-meta"><span className={`status-pill ${item.status === "ready_to_submit" ? "blue" : item.status === "drafting" ? "amber" : "gray"}`}><i />{labels[item.status] ?? item.status}</span>{item.archived_at && <span className="archived-label">Archived</span>}<span>Updated {new Date(item.updated_at).toLocaleDateString()}</span></div></div>
      <div className="manuscript-card-actions"><Link className="secondary-button" href={`/manuscripts/${item.id}`}>View / edit</Link><button className="secondary-button" onClick={() => void toggleArchive(item)} type="button">{item.archived_at ? "Restore" : "Archive"}</button><button className="danger-button" onClick={() => void remove(item)} type="button">Delete</button></div>
    </article>)}</div>}
    {!loading && <p className="list-count" aria-live="polite">{items.length} manuscript{items.length === 1 ? "" : "s"}</p>}
    <button className="refresh-control" type="button" onClick={() => router.refresh()}>Refresh page</button>
  </>;
}

export function ManuscriptEditor({ id, mode }: { id?: string; mode: "create" | "edit" }) {
  const [item, setItem] = useState<Manuscript | null>(null);
  const [title, setTitle] = useState(""); const [description, setDescription] = useState(""); const [status, setStatus] = useState("idea");
  const [loading, setLoading] = useState(mode === "edit"); const [saving, setSaving] = useState(false); const [error, setError] = useState(""); const [success, setSuccess] = useState("");
  const router = useRouter();
  useEffect(() => { if (!id) return; let active = true; void fetch(`/api/manuscripts/${id}`, { cache: "no-store" }).then(async (response) => { if (!response.ok) throw new Error(await responseError(response)); return response.json(); }).then((body) => { if (active) { setItem(body.manuscript); setTitle(body.manuscript.title); setDescription(body.manuscript.description ?? ""); setStatus(body.manuscript.status); } }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load manuscript."); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [id]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(mode === "create" ? "/api/manuscripts" : `/api/manuscripts/${id}`, { method: mode === "create" ? "POST" : "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, description, status }) });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json(); setItem(body.manuscript); setSuccess("Manuscript saved.");
      if (mode === "create") router.push(`/manuscripts/${body.manuscript.id}`);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save manuscript."); }
    finally { setSaving(false); }
  }
  if (loading) return <div className="empty-panel" role="status">Loading manuscript…</div>;
  if (mode === "edit" && error && !item) return <p className="error-message" role="alert">{error}</p>;
  return <section className="panel editor-panel">
    {error && <p className="error-message" role="alert">{error}</p>}{success && <p className="success-message" role="status">{success}</p>}
    <form className="manuscript-form" onSubmit={submit}>
      <label>Title <span aria-hidden="true">*</span><input required maxLength={300} value={title} onChange={(event) => setTitle(event.target.value)} autoFocus /></label>
      <label>Description <span className="field-note">Optional</span><textarea rows={5} maxLength={10000} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <label>Manuscript status<select value={status} onChange={(event) => setStatus(event.target.value)}>{Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <div className="form-actions"><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : mode === "create" ? "Create manuscript" : "Save changes"}</button><Link className="secondary-button" href={mode === "create" ? "/manuscripts" : `/manuscripts/${id}`}>Cancel</Link></div>
    </form>
    {item && <p className="record-timestamp">Created {new Date(item.created_at).toLocaleString()} · Updated {new Date(item.updated_at).toLocaleString()}</p>}
  </section>;
}

export function ManuscriptDetailActions({ id, archivedAt }: { id: string; archivedAt: string | null }) {
  const router = useRouter(); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  async function toggle() { setBusy(true); setError(""); try { const response = await fetch(`/api/manuscripts/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ archived: !archivedAt }) }); if (!response.ok) throw new Error(await responseError(response)); router.refresh(); } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update manuscript."); } finally { setBusy(false); } }
  async function remove() { if (!window.confirm("Delete this manuscript and its linked records? This cannot be undone.")) return; setBusy(true); setError(""); try { const response = await fetch(`/api/manuscripts/${id}`, { method: "DELETE" }); if (!response.ok) throw new Error(await responseError(response)); router.push("/manuscripts"); } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete manuscript."); } finally { setBusy(false); } }
  return <div className="detail-actions">{error && <p className="error-message" role="alert">{error}</p>}<button className="secondary-button" type="button" disabled={busy} onClick={() => void toggle()}>{archivedAt ? "Restore manuscript" : "Archive manuscript"}</button><button className="danger-button" type="button" disabled={busy} onClick={() => void remove()}>Delete manuscript</button></div>;
}

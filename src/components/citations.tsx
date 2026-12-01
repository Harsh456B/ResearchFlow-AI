"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";

type Citation = { id: string; project_id: string; title: string; authors: string; year: number | null; journal: string | null; volume: string | null; issue: string | null; pages: string | null; doi: string | null; url: string | null; doi_check_status: string; doi_checked_at: string | null; project: { id: string; title: string } };
type Manuscript = { id: string; title: string };
type Metadata = { title: string; authors: string; year: number | null; journal: string | null; volume: string | null; issue: string | null; pages: string | null; doi: string; url: string | null };
type Lookup = { status: string; metadata: Metadata | null; doi_check_status?: string; doi_checked_at?: string };
type Fields = { projectId: string; title: string; authors: string; year: string; journal: string; volume: string; issue: string; pages: string; doi: string; url: string };
const emptyFields = (projectId = ""): Fields => ({ projectId, title: "", authors: "", year: "", journal: "", volume: "", issue: "", pages: "", doi: "", url: "" });
const statusLabels: Record<string, string> = { not_checked: "Not checked", matched: "Matched", mismatch: "Mismatch", not_found: "Not found", unavailable: "Unavailable" };

async function responseError(response: Response) {
  const body = await response.json().catch(() => ({}));
  return typeof body.error === "string" ? body.error : "Something went wrong. Please try again.";
}

function fieldsFromCitation(item: Citation): Fields {
  return { projectId: item.project_id, title: item.title, authors: item.authors, year: item.year?.toString() ?? "", journal: item.journal ?? "", volume: item.volume ?? "", issue: item.issue ?? "", pages: item.pages ?? "", doi: item.doi ?? "", url: item.url ?? "" };
}

function toPayload(fields: Fields) {
  return { ...fields, year: fields.year ? Number(fields.year) : null, journal: fields.journal || null, volume: fields.volume || null, issue: fields.issue || null, pages: fields.pages || null, doi: fields.doi || null, url: fields.url || null };
}

export function CitationManager() {
  const [citations, setCitations] = useState<Citation[]>([]);
  const [manuscripts, setManuscripts] = useState<Manuscript[]>([]);
  const [search, setSearch] = useState("");
  const [projectId, setProjectId] = useState("all");
  const [fields, setFields] = useState<Fields>(emptyFields());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false);
  const [confirmedCrossref, setConfirmedCrossref] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const requestSequence = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true); setError("");
    const params = new URLSearchParams({ search, projectId });
    try {
      const response = await fetch(`/api/citations?${params}`, { cache: "no-store" });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json();
      if (requestId === requestSequence.current) setCitations(body.citations);
    } catch (reason) {
      if (requestId === requestSequence.current) setError(reason instanceof Error ? reason.message : "Could not load citations.");
    } finally { if (requestId === requestSequence.current) setLoading(false); }
  }, [search, projectId]);

  useEffect(() => {
    let active = true;
    void fetch("/api/manuscripts?archived=include", { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error(await responseError(response));
      return response.json();
    }).then((body) => { if (active) setManuscripts(body.manuscripts.map((item: Manuscript) => ({ id: item.id, title: item.title }))); }).catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "Could not load manuscripts."); });
    return () => { active = false; };
  }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, search ? 250 : 0); return () => clearTimeout(timer); }, [load, search]);

  function startCreate() {
    setEditingId(null); setFields(emptyFields(manuscripts[0]?.id ?? "")); setLookup(null); setConfirmedCrossref(false); setError(""); setSuccess(""); setShowForm(true);
  }
  function startEdit(item: Citation) {
    setEditingId(item.id); setFields(fieldsFromCitation(item)); setLookup(null); setConfirmedCrossref(false); setError(""); setSuccess(""); setShowForm(true);
  }
  function setField<K extends keyof Fields>(key: K, value: Fields[K]) { setFields((current) => ({ ...current, [key]: value })); setLookup(null); setConfirmedCrossref(false); }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const response = await fetch(editingId ? `/api/citations/${editingId}` : "/api/citations", { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(toPayload(fields)) });
      if (!response.ok) throw new Error(await responseError(response));
      const body = await response.json();
      let savedMessage = editingId ? "Citation updated." : "Citation added.";
      if (confirmedCrossref) {
        try {
          const verification = await fetch(`/api/citations/${body.citation.id}/verify`, { method: "POST" });
          if (verification.ok) {
            const result = await verification.json();
            savedMessage += ` DOI status: ${statusLabels[result.doi_check_status] ?? result.doi_check_status}.`;
          } else savedMessage += " DOI status is not checked; verify the saved citation when available.";
        } catch { savedMessage += " DOI status is not checked; verify the saved citation when available."; }
      }
      setSuccess(savedMessage); setShowForm(false); setEditingId(null); setLookup(null); setConfirmedCrossref(false); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not save citation."); }
    finally { setSaving(false); }
  }

  async function checkDoi() {
    if (!fields.doi.trim()) { setError("Enter a DOI before checking metadata."); return; }
    setChecking(true); setError(""); setLookup(null);
    try {
      const response = editingId
        ? await fetch(`/api/citations/${editingId}/verify`, { method: "POST" })
        : await fetch("/api/citations/lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ doi: fields.doi, current: { title: fields.title, authors: fields.authors, year: fields.year ? Number(fields.year) : null, journal: fields.journal, volume: fields.volume, issue: fields.issue, pages: fields.pages, doi: fields.doi, url: fields.url } }) });
      if (!response.ok) throw new Error(await responseError(response));
      const result = await response.json() as Lookup;
      setLookup(result);
      if (editingId && result.doi_check_status) setCitations((current) => current.map((item) => item.id === editingId ? { ...item, doi_check_status: result.doi_check_status!, doi_checked_at: result.doi_checked_at ?? null } : item));
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not check this DOI."); }
    finally { setChecking(false); }
  }

  function acceptMetadata(metadata: Metadata) {
    setFields((current) => ({ ...current, title: metadata.title, authors: metadata.authors, year: metadata.year?.toString() ?? "", journal: metadata.journal ?? "", volume: metadata.volume ?? "", issue: metadata.issue ?? "", pages: metadata.pages ?? "", doi: metadata.doi, url: metadata.url ?? "" }));
    setLookup(null); setConfirmedCrossref(true); setSuccess("Crossref metadata copied into the form. Review it and save to apply.");
  }

  async function remove(item: Citation) {
    if (!window.confirm(`Delete “${item.title}” from ${item.project.title}?`)) return;
    try { const response = await fetch(`/api/citations/${item.id}`, { method: "DELETE" }); if (!response.ok) throw new Error(await responseError(response)); await load(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not delete citation."); }
  }

  return <>
    <div className="section-heading section-heading-row"><div><div className="eyebrow">RESEARCHFLOW WORKSPACE</div><h1>Citations</h1><p>Keep source metadata connected to the manuscript it supports.</p></div><button type="button" className="primary-button" onClick={startCreate} disabled={manuscripts.length === 0}>＋ Add citation</button></div>
    {success && <p className="success-message" role="status">{success}</p>}
    {error && <p className="error-message" role="alert">{error} <button type="button" className="inline-button" onClick={() => void load()}>Try again</button></p>}
    <div className="citation-toolbar">
      <label>Search citations<input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search titles" /></label>
      <label>Manuscript<select value={projectId} onChange={(event) => setProjectId(event.target.value)}><option value="all">All manuscripts</option>{manuscripts.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
    </div>
    {showForm && <section className="panel editor-panel citation-editor"><div className="panel-heading"><div><h2>{editingId ? "Edit citation" : "Add citation"}</h2><p>Enter details manually or review metadata from Crossref.</p></div></div>
      <form className="citation-form" onSubmit={submit}>
        <label>Manuscript<select required value={fields.projectId} onChange={(event) => setField("projectId", event.target.value)}><option value="" disabled>Select a manuscript</option>{manuscripts.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>
        <label>Title<input required maxLength={1000} value={fields.title} onChange={(event) => setField("title", event.target.value)} /></label>
        <label>Authors <span className="field-note">Separate authors with commas</span><textarea rows={2} maxLength={5000} value={fields.authors} onChange={(event) => setField("authors", event.target.value)} /></label>
        <div className="citation-fields-grid"><label>Publication year<input type="number" min="1000" max="9999" value={fields.year} onChange={(event) => setField("year", event.target.value)} /></label><label>Journal<input maxLength={1000} value={fields.journal} onChange={(event) => setField("journal", event.target.value)} /></label><label>Volume<input maxLength={100} value={fields.volume} onChange={(event) => setField("volume", event.target.value)} /></label><label>Issue<input maxLength={100} value={fields.issue} onChange={(event) => setField("issue", event.target.value)} /></label><label>Pages<input maxLength={100} value={fields.pages} onChange={(event) => setField("pages", event.target.value)} /></label></div>
        <label>DOI<input maxLength={500} value={fields.doi} onChange={(event) => setField("doi", event.target.value)} placeholder="10.xxxx/example" /></label>
        <label>URL<input type="url" maxLength={2000} value={fields.url} onChange={(event) => setField("url", event.target.value)} placeholder="https://…" /></label>
        <div className="citation-lookup"><button type="button" className="secondary-button" disabled={checking || !fields.doi.trim()} onClick={() => void checkDoi()}>{checking ? "Checking Crossref…" : "Check DOI with Crossref"}</button><span>Lookup only runs when you ask. Manual entry remains available.</span></div>
        {lookup && <div className={`lookup-result ${lookup.status}`} role="status"><strong>Crossref status: {statusLabels[lookup.status] ?? lookup.status.replaceAll("_", " ")}</strong><p>{lookup.metadata ? `${lookup.metadata.title}${lookup.metadata.year ? ` · ${lookup.metadata.year}` : ""}${lookup.metadata.journal ? ` · ${lookup.metadata.journal}` : ""}` : lookup.status === "not_found" ? "Crossref has no record for this DOI." : "Crossref could not be reached or returned unusable metadata. You can continue with manual entry."}</p>{lookup.metadata && <button type="button" className="secondary-button" onClick={() => acceptMetadata(lookup.metadata!)}>Use Crossref metadata</button>}</div>}
        <div className="form-actions"><button className="primary-button" type="submit" disabled={saving}>{saving ? "Saving…" : editingId ? "Save changes" : "Add citation"}</button><button className="secondary-button" type="button" onClick={() => { setShowForm(false); setEditingId(null); setLookup(null); setConfirmedCrossref(false); }}>Cancel</button></div>
      </form>
    </section>}
    {manuscripts.length === 0 && !loading && <div className="empty-panel"><h2>Add a manuscript first</h2><p>Citations are associated with one of your manuscripts. Create one before adding citations.</p></div>}
    {loading ? <div className="empty-panel" role="status">Loading citations…</div> : citations.length === 0 && manuscripts.length > 0 ? <div className="empty-panel"><span className="empty-icon" aria-hidden="true">＋</span><h2>{search || projectId !== "all" ? "No matching citations" : "No citations yet"}</h2><p>{search || projectId !== "all" ? "Adjust the search or manuscript filter to see more records." : "Add citation details manually or look up a DOI with Crossref."}</p></div> : <div className="citation-list">{citations.map((item) => <article className="citation-card" key={item.id}>
      <div className="citation-card-main"><h2>{item.title}</h2><p>{item.authors || "Author details not entered."}{item.year ? ` · ${item.year}` : ""}{item.journal ? ` · ${item.journal}` : ""}</p><div className="citation-meta"><span>Manuscript: <strong>{item.project.title}</strong></span><span className={`doi-status ${item.doi_check_status}`}>DOI: {statusLabels[item.doi_check_status] ?? item.doi_check_status}</span>{item.doi && <span>DOI {item.doi}</span>}</div><div className="citation-extra">{[item.volume && `Vol. ${item.volume}`, item.issue && `Issue ${item.issue}`, item.pages && `Pages ${item.pages}`].filter(Boolean).join(" · ")}{item.url && <a href={item.url} target="_blank" rel="noreferrer">Open source link</a>}</div></div>
      <div className="manuscript-card-actions"><button className="secondary-button" type="button" onClick={() => startEdit(item)}>Edit</button><button className="danger-button" type="button" onClick={() => void remove(item)}>Delete</button></div>
    </article>)}</div>}
    {!loading && <p className="list-count" aria-live="polite">{citations.length} citation{citations.length === 1 ? "" : "s"}</p>}
  </>;
}

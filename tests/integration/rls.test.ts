import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { lookupCrossrefDoi } from "@/lib/crossref/client";
import { draftRevisionTasks } from "@/lib/ai/draft-tasks";

const userA = "00000000-0000-4000-8000-000000000001";
const userB = "00000000-0000-4000-8000-000000000002";
const projectA = "10000000-0000-4000-8000-000000000001";
const projectB = "10000000-0000-4000-8000-000000000002";
const submissionA = "20000000-0000-4000-8000-000000000001";
const submissionB = "20000000-0000-4000-8000-000000000002";
const commentA = "30000000-0000-4000-8000-000000000001";

describe("Phase 2 PostgreSQL schema and row-level security", () => {
  const db = new PGlite();

  beforeAll(async () => {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      insert into auth.users (id) values ('${userA}'), ('${userB}');
    `);
    const migration = await readFile(resolve(process.cwd(), "supabase/migrations/20261201000000_phase_2_schema.sql"), "utf8");
    await db.exec(migration);
    const citationMigration = await readFile(resolve(process.cwd(), "supabase/migrations/20261201120000_phase_4_citations.sql"), "utf8");
    await db.exec(citationMigration);
    const aiMigration = await readFile(resolve(process.cwd(), "supabase/migrations/20261202100000_phase_6_ai_usage_reservations.sql"), "utf8");
    await db.exec(aiMigration);
    await db.exec(`
      insert into public.projects (id, owner_id, title) values
        ('${projectA}', '${userA}', 'Synthetic manuscript A'),
        ('${projectB}', '${userB}', 'Synthetic manuscript B');
      insert into public.submissions (id, project_id, journal_name) values
        ('${submissionA}', '${projectA}', 'Synthetic Journal A'),
        ('${submissionB}', '${projectB}', 'Synthetic Journal B');
      insert into public."references" (project_id, title, doi) values ('${projectA}', 'Synthetic citation A', '10.1000/example-a');
      insert into public.reviewer_comments (id, submission_id, body) values ('${commentA}', '${submissionA}', 'Synthetic reviewer comment.');
      insert into public.revision_tasks (submission_id, reviewer_comment_id, title) values ('${submissionA}', '${commentA}', 'Synthetic revision task.');
      insert into public.ai_usage_daily (owner_id, usage_date, request_count) values ('${userA}', current_date, 1), ('${userB}', current_date, 1);
    `);
  });

  afterAll(async () => { await db.close(); });

  async function assumeUser(id: string) {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${id}', false); set role authenticated;`);
  }

  async function assumeServiceUser(id: string) {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${id}', false); set role service_role;`);
  }

  it("applies the migration with RLS enabled on every user-owned table", async () => {
    const result = await db.query<{ relname: string; relrowsecurity: boolean }>(`
      select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = any(array['projects','submissions','references','reviewer_comments','revision_tasks','ai_usage_daily'])
      order by c.relname
    `);
    expect(result.rows).toHaveLength(6);
    expect(result.rows.every((row) => row.relrowsecurity)).toBe(true);
  });

  it("isolates parent and child records, including references, comments, tasks, and usage", async () => {
    await assumeUser(userA);
    for (const table of ["projects", "submissions", '"references"', "reviewer_comments", "revision_tasks", "ai_usage_daily"]) {
      const result = await db.query(`select count(*)::int as count from public.${table}`);
      expect((result.rows[0] as { count: number }).count).toBe(1);
    }
    const foreignProject = await db.query("select id from public.projects where id = $1", [projectB]);
    expect(foreignProject.rows).toHaveLength(0);
    const foreignSubmission = await db.query("select id from public.submissions where id = $1", [submissionB]);
    expect(foreignSubmission.rows).toHaveLength(0);
  });

  it("blocks inserts that claim another user's ownership", async () => {
    await assumeUser(userA);
    await expect(db.query("insert into public.projects (owner_id, title) values ($1, $2)", [userB, "Synthetic spoof"])).rejects.toThrow(/row-level security/i);
  });

  it("supports authenticated manuscript create, view, edit, archive, restore, and delete", async () => {
    await assumeUser(userA);
    const inserted = await db.query<{ id: string; title: string; status: string; archived_at: string | null }>(
      "insert into public.projects (owner_id, title, description, status) values ($1, $2, $3, $4) returning id, title, status, archived_at",
      [userA, "Synthetic CRUD manuscript", "Synthetic details", "drafting"],
    );
    const id = inserted.rows[0]!.id;
    expect(inserted.rows[0]).toMatchObject({ title: "Synthetic CRUD manuscript", status: "drafting", archived_at: null });
    const viewed = await db.query("select title from public.projects where id = $1", [id]);
    expect(viewed.rows[0]).toEqual({ title: "Synthetic CRUD manuscript" });
    await db.query("update public.projects set title = $1 where id = $2 and owner_id = $3", ["Edited synthetic manuscript", id, userA]);
    await db.query("update public.projects set archived_at = now() where id = $1 and owner_id = $2", [id, userA]);
    const archived = await db.query<{ status: string; archived_at: string | null }>("select status, archived_at from public.projects where id = $1", [id]);
    expect(archived.rows[0]?.status).toBe("drafting");
    expect(archived.rows[0]?.archived_at).not.toBeNull();
    await db.query("update public.projects set archived_at = null where id = $1 and owner_id = $2", [id, userA]);
    expect((await db.query("select id from public.projects where id = $1 and archived_at is null", [id])).rows).toHaveLength(1);
    await db.query("delete from public.projects where id = $1 and owner_id = $2", [id, userA]);
    expect((await db.query("select id from public.projects where id = $1", [id])).rows).toHaveLength(0);
  });

  it("supports authenticated submission CRUD, manuscript association, date fields, and dependent cleanup", async () => {
    await assumeUser(userA);
    const inserted = await db.query<{ id: string; project_id: string; journal_name: string; status: string; version_label: string; submitted_at: string; decision_due_at: string; decision_at: string; revision_due_at: string }>(
      `insert into public.submissions (project_id, journal_name, status, version_label, submitted_at, decision_due_at, decision_at, revision_due_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8) returning id, project_id, journal_name, status, version_label, submitted_at, decision_due_at, decision_at, revision_due_at`,
      [projectA, "Synthetic Journal CRUD", "submitted", "v1.1", "2026-06-02T12:00:00Z", "2026-07-15T12:00:00Z", null, null],
    );
    const record = inserted.rows[0]!;
    expect(record).toMatchObject({ project_id: projectA, journal_name: "Synthetic Journal CRUD", status: "submitted", version_label: "v1.1" });
    expect(new Date(record.submitted_at).toISOString()).toContain("2026-06-02");
    expect(new Date(record.decision_due_at).toISOString()).toContain("2026-07-15");
    await db.query("insert into public.reviewer_comments (submission_id, body) values ($1, $2)", [record.id, "Synthetic dependent reviewer note"]);
    await db.query("insert into public.revision_tasks (submission_id, title) values ($1, $2)", [record.id, "Synthetic dependent revision task"]);
    await db.query("update public.submissions set journal_name = $1, status = $2, decision_at = $3, revision_due_at = $4 where id = $5", ["Edited Synthetic Journal", "revision_requested", "2026-07-20T12:00:00Z", "2026-08-10T12:00:00Z", record.id]);
    const edited = await db.query<{ journal_name: string; status: string; decision_at: string; revision_due_at: string }>("select journal_name, status, decision_at, revision_due_at from public.submissions where id = $1", [record.id]);
    expect(edited.rows[0]).toMatchObject({ journal_name: "Edited Synthetic Journal", status: "revision_requested" });
    expect(new Date(edited.rows[0]!.decision_at).toISOString()).toContain("2026-07-20");
    expect(new Date(edited.rows[0]!.revision_due_at).toISOString()).toContain("2026-08-10");
    await assumeUser(userB);
    expect((await db.query("select id from public.submissions where id = $1", [record.id])).rows).toHaveLength(0);
    expect((await db.query("delete from public.submissions where id = $1 returning id", [record.id])).rows).toHaveLength(0);
    await assumeUser(userA);
    await db.query("delete from public.submissions where id = $1", [record.id]);
    expect((await db.query("select id from public.submissions where id = $1", [record.id])).rows).toHaveLength(0);
    expect((await db.query("select id from public.reviewer_comments where submission_id = $1", [record.id])).rows).toHaveLength(0);
    expect((await db.query("select id from public.revision_tasks where submission_id = $1", [record.id])).rows).toHaveLength(0);
  });

  it("stores citations under their manuscript and rejects case-variant duplicate DOIs", async () => {
    await assumeUser(userA);
    const inserted = await db.query<{ id: string; project_id: string; title: string; authors: string; year: number; doi_check_status: string }>(
      `insert into public."references" (project_id, title, authors, year, journal, volume, issue, pages, doi, url)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id, project_id, title, authors, year, doi_check_status`,
      [projectA, "Synthetic DOI integration fixture", "Avery Researcher, Example", 2026, "Journal of Synthetic Tests", "12", "3", "10-20", "10.5555/Synthetic.2026.01", "https://doi.org/10.5555/synthetic.2026.01"],
    );
    expect(inserted.rows[0]).toMatchObject({ project_id: projectA, title: "Synthetic DOI integration fixture", authors: "Avery Researcher, Example", year: 2026, doi_check_status: "not_checked" });
    await expect(db.query(
      `insert into public."references" (project_id, title, doi) values ($1, $2, $3)`,
      [projectA, "Duplicate synthetic DOI", "10.5555/synthetic.2026.01"],
    )).rejects.toThrow(/unique constraint/i);
    const foreignRows = await db.query(`select id from public."references" where project_id = $1`, [projectB]);
    expect(foreignRows.rows).toHaveLength(0);
  });

  it("records a DOI status from a mocked Crossref response without replacing citation fields", async () => {
    await assumeUser(userA);
    const citation = await db.query<{ id: string; doi: string; title: string }>(
      `insert into public."references" (project_id, title, authors, year, journal, doi)
       values ($1, $2, $3, $4, $5, $6) returning id, doi, title`,
      [projectA, "Synthetic Crossref test record", "Avery Researcher", 2026, "Synthetic Tests Journal", "10.5555/synthetic-crossref-test"],
    );
    const fetchMock = async () => ({ status: 200, ok: true, json: async () => ({ message: {
      DOI: "10.5555/synthetic-crossref-test", title: ["Synthetic Crossref test record"],
      author: [{ given: "Avery", family: "Researcher" }], issued: { "date-parts": [[2026]] },
      "container-title": ["Synthetic Tests Journal"],
    } }) }) as Response;
    const result = await lookupCrossrefDoi(citation.rows[0]!.doi, { title: citation.rows[0]!.title, authors: "Avery Researcher", year: 2026, journal: "Synthetic Tests Journal" }, fetchMock);
    expect(result.status).toBe("matched");
    await db.query(`update public."references" set doi_check_status = $1, doi_checked_at = now() where id = $2`, [result.status, citation.rows[0]!.id]);
    const stored = await db.query<{ title: string; doi_check_status: string }>(`select title, doi_check_status from public."references" where id = $1`, [citation.rows[0]!.id]);
    expect(stored.rows[0]).toEqual({ title: "Synthetic Crossref test record", doi_check_status: "matched" });
  });

  it("keeps AI task drafts transient until accepted and supports reviewer comments and deadline tracking", async () => {
    await assumeUser(userA);
    const comment = await db.query<{ id: string }>("insert into public.reviewer_comments (submission_id, round_label, reviewer_label, body) values ($1, $2, $3, $4) returning id", [submissionA, "Round 2", "Reviewer 1", "Synthetic comment requesting a clearer method explanation."]);
    const mockResponse = vi.fn(async () => ({ outputText: JSON.stringify({ tasks: [{ title: "Clarify the method", details: "Add a concise explanation of the analysis steps." }] }), inputTokens: 32, outputTokens: 24 }));
    const drafts = await draftRevisionTasks("Synthetic comment requesting a clearer method explanation.", "mock-model", 200, mockResponse);
    expect(mockResponse).toHaveBeenCalledTimes(1);
    expect(drafts.tasks).toEqual([{ title: "Clarify the method", details: "Add a concise explanation of the analysis steps." }]);
    expect((await db.query("select id from public.revision_tasks where reviewer_comment_id = $1", [comment.rows[0]!.id])).rows).toHaveLength(0);
    const accepted = await db.query<{ id: string; status: string; source: string; reviewer_comment_id: string; due_at: string }>(
      "insert into public.revision_tasks (submission_id, reviewer_comment_id, title, details, due_at, source) values ($1, $2, $3, $4, $5, $6) returning id, status, source, reviewer_comment_id, due_at",
      [submissionA, comment.rows[0]!.id, drafts.tasks[0]!.title, drafts.tasks[0]!.details, "2026-12-15T12:00:00Z", "ai_draft"],
    );
    expect(accepted.rows[0]).toMatchObject({ status: "open", source: "ai_draft", reviewer_comment_id: comment.rows[0]!.id });
    expect(new Date(accepted.rows[0]!.due_at).toISOString()).toContain("2026-12-15");
    await db.query("update public.revision_tasks set status = 'done' where id = $1", [accepted.rows[0]!.id]);
    expect((await db.query("select status from public.revision_tasks where id = $1", [accepted.rows[0]!.id])).rows[0]).toEqual({ status: "done" });
    await db.query("update public.reviewer_comments set body = $1 where id = $2", ["Edited synthetic comment", comment.rows[0]!.id]);
    expect((await db.query("select body from public.reviewer_comments where id = $1", [comment.rows[0]!.id])).rows[0]).toEqual({ body: "Edited synthetic comment" });
    await db.query("delete from public.reviewer_comments where id = $1", [comment.rows[0]!.id]);
    expect((await db.query("select reviewer_comment_id from public.revision_tasks where id = $1", [accepted.rows[0]!.id])).rows[0]).toEqual({ reviewer_comment_id: null });
    await assumeUser(userB);
    expect((await db.query("select id from public.revision_tasks where id = $1", [accepted.rows[0]!.id])).rows).toHaveLength(0);
  });

  it("atomically reserves and reconciles per-user daily and monthly AI usage", async () => {
    await assumeUser(userA);
    await expect(db.query("select public.reserve_ai_usage($1, $2, $3, $4)", [userA, 3, 0.5, 0.02])).rejects.toThrow(/permission denied/i);
    await expect(db.query("update public.ai_usage_daily set request_count = 0 where owner_id = $1", [userA])).rejects.toThrow(/permission denied/i);
    await expect(db.query("delete from public.ai_usage_daily where owner_id = $1", [userA])).rejects.toThrow(/permission denied/i);
    await assumeServiceUser(userA);
    const reserve = async (limit: number, monthly: number, amount: number) => (await db.query<{ reserved: boolean }>("select public.reserve_ai_usage($1, $2, $3, $4) as reserved", [userA, limit, monthly, amount])).rows[0]!.reserved;
    expect(await reserve(3, 0.5, 0.02)).toBe(true);
    expect(await reserve(3, 0.5, 0.02)).toBe(true);
    expect(await reserve(3, 0.5, 0.02)).toBe(false);
    await db.query("select public.settle_ai_usage($1,$2,$3,$4,$5,$6)", [userA, 0.02, 100, 50, 0.018, true]);
    await db.query("select public.settle_ai_usage($1,$2,$3,$4,$5,$6)", [userA, 0.02, 0, 0, 0, false]);
    expect(await reserve(10, 0.01, 0.02)).toBe(false);
    await assumeUser(userA);
    const usage = await db.query<{ request_count: number; input_tokens: number; output_tokens: number; reserved_cost: string; cost_estimate: string }>("select request_count,input_tokens,output_tokens,reserved_cost,cost_estimate from public.ai_usage_daily where owner_id = $1 and usage_date = current_date", [userA]);
    expect(usage.rows[0]).toMatchObject({ request_count: 3, input_tokens: 100, output_tokens: 50, reserved_cost: "0.000000", cost_estimate: "0.018000" });
  });

  it("enforces schema constraints and parent-child ownership relationships", async () => {
    await assumeUser(userA);
    await expect(db.query("insert into public.projects (owner_id, title) values ($1, $2)", [userA, "   "])).rejects.toThrow(/check constraint/i);
    await expect(db.query("insert into public.submissions (project_id, journal_name) values ($1, $2)", [projectB, "Synthetic foreign journal"])).rejects.toThrow(/row-level security/i);
  });

  it("cascades user deletion through manuscripts and dependent records", async () => {
    await db.exec("reset role");
    await db.query("delete from auth.users where id = $1", [userA]);
    const expectedCounts = new Map([
      ["projects", 1],
      ["submissions", 1],
      ['"references"', 0],
      ["reviewer_comments", 0],
      ["revision_tasks", 0],
      ["ai_usage_daily", 1],
    ]);
    for (const [table, expected] of expectedCounts) {
      const result = await db.query(`select count(*)::int as count from public.${table}`);
      expect((result.rows[0] as { count: number }).count).toBe(expected);
    }
  });
});

-- Phase 2 foundation: user-owned publication workflow records.
-- Auth users are managed by Supabase; application records never store credentials.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 300),
  description text,
  status text not null default 'idea' check (status in ('idea', 'drafting', 'ready_to_submit', 'archived')),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.submissions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  journal_name text not null check (length(btrim(journal_name)) between 1 and 300),
  status text not null default 'planned' check (status in ('planned', 'submitted', 'under_review', 'revision_requested', 'accepted', 'rejected', 'withdrawn')),
  submitted_at timestamptz,
  decision_due_at timestamptz,
  decision_at timestamptz,
  revision_due_at timestamptz,
  version_label text check (version_label is null or length(version_label) <= 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public."references" (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (length(btrim(title)) between 1 and 1000),
  authors text not null default '',
  year integer check (year is null or year between 1000 and 9999),
  journal text,
  volume text,
  issue text,
  pages text,
  doi text,
  url text,
  doi_check_status text not null default 'not_checked' check (doi_check_status in ('not_checked', 'matched', 'mismatch', 'not_found', 'unavailable')),
  doi_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index references_project_doi_unique on public."references"(project_id, doi) where doi is not null;

create table public.reviewer_comments (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  round_label text check (round_label is null or length(round_label) <= 100),
  reviewer_label text check (reviewer_label is null or length(reviewer_label) <= 100),
  body text not null check (length(btrim(body)) between 1 and 20000),
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.revision_tasks (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  reviewer_comment_id uuid references public.reviewer_comments(id) on delete set null,
  title text not null check (length(btrim(title)) between 1 and 500),
  details text,
  status text not null default 'open' check (status in ('open', 'done')),
  due_at timestamptz,
  source text not null default 'manual' check (source in ('manual', 'ai_draft')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_usage_daily (
  owner_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  request_count integer not null default 0 check (request_count >= 0),
  input_tokens bigint not null default 0 check (input_tokens >= 0),
  output_tokens bigint not null default 0 check (output_tokens >= 0),
  reserved_cost numeric(12, 6) not null default 0 check (reserved_cost >= 0),
  cost_estimate numeric(12, 6) not null default 0 check (cost_estimate >= 0),
  updated_at timestamptz not null default now(),
  primary key (owner_id, usage_date)
);

create index projects_owner_archived_idx on public.projects(owner_id, archived_at);
create index submissions_project_status_due_idx on public.submissions(project_id, status, decision_due_at);
create index references_project_idx on public."references"(project_id);
create index reviewer_comments_submission_idx on public.reviewer_comments(submission_id);
create index revision_tasks_submission_status_idx on public.revision_tasks(submission_id, status);

create trigger projects_set_updated_at before update on public.projects for each row execute function public.set_updated_at();
create trigger submissions_set_updated_at before update on public.submissions for each row execute function public.set_updated_at();
create trigger references_set_updated_at before update on public."references" for each row execute function public.set_updated_at();
create trigger reviewer_comments_set_updated_at before update on public.reviewer_comments for each row execute function public.set_updated_at();
create trigger revision_tasks_set_updated_at before update on public.revision_tasks for each row execute function public.set_updated_at();
create trigger ai_usage_daily_set_updated_at before update on public.ai_usage_daily for each row execute function public.set_updated_at();

alter table public.projects enable row level security;
alter table public.submissions enable row level security;
alter table public."references" enable row level security;
alter table public.reviewer_comments enable row level security;
alter table public.revision_tasks enable row level security;
alter table public.ai_usage_daily enable row level security;

create policy projects_owner_all on public.projects for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create policy submissions_owner_all on public.submissions for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));

create policy references_owner_all on public."references" for all to authenticated
  using (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.projects p where p.id = project_id and p.owner_id = (select auth.uid())));

create policy reviewer_comments_owner_all on public.reviewer_comments for all to authenticated
  using (exists (
    select 1 from public.submissions s join public.projects p on p.id = s.project_id
    where s.id = submission_id and p.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.submissions s join public.projects p on p.id = s.project_id
    where s.id = submission_id and p.owner_id = (select auth.uid())
  ));

create policy revision_tasks_owner_all on public.revision_tasks for all to authenticated
  using (exists (
    select 1 from public.submissions s join public.projects p on p.id = s.project_id
    where s.id = submission_id and p.owner_id = (select auth.uid())
  ))
  with check (
    exists (
      select 1 from public.submissions s join public.projects p on p.id = s.project_id
      where s.id = submission_id and p.owner_id = (select auth.uid())
    )
    and (reviewer_comment_id is null or exists (
      select 1 from public.reviewer_comments c where c.id = reviewer_comment_id and c.submission_id = submission_id
    ))
  );

create policy ai_usage_daily_owner_all on public.ai_usage_daily for all to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

revoke all on public.projects, public.submissions, public."references", public.reviewer_comments, public.revision_tasks, public.ai_usage_daily from anon;
grant select, insert, update, delete on public.projects, public.submissions, public."references", public.reviewer_comments, public.revision_tasks, public.ai_usage_daily to authenticated;

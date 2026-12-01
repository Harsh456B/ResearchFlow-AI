-- Normalize the DOI uniqueness boundary case-insensitively for all existing rows.
drop index if exists public.references_project_doi_unique;
create unique index references_project_doi_unique
  on public."references" (project_id, lower(doi))
  where doi is not null;

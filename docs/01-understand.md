# Understand: ResearchFlow AI

**Project:** ResearchFlow AI - Intelligent Research Management Assistant  
**Developer:** Harsh Bhogal  
**Lifecycle stage:** Understand  
**Planning horizon:** One developer, one month

## Problem statement

Researchers often coordinate papers, references, manuscript versions, journal requirements, submission steps, reviewer comments, and deadlines across unrelated files and tools. This fragmentation makes it harder to see what needs attention, keep submission details together, and move a manuscript from draft to decision. ResearchFlow AI will provide a focused workspace for organizing those research-publication tasks. The MVP should reduce tracking overhead; it will not claim to judge research quality or automate scholarly decisions.

## Target users and pain points

### Primary users

- **Individual researchers and graduate students** managing one or a few manuscripts without dedicated editorial support.
- **Independent academics and early-career researchers** coordinating references, target journals, revisions, and deadlines themselves.

### Pain points to validate

- Manuscript status, next steps, and due dates are scattered among notes, spreadsheets, email, and calendars.
- It is easy to lose track of which manuscript version or journal requirements are current.
- Reviewer comments and revision actions can be difficult to organize and mark as resolved.
- Citation details need manual checking and can be incomplete or inconsistent.
- Researchers lack a simple, at-a-glance view of active submissions and upcoming work.

These are initial product hypotheses, not findings from user interviews. Validate them with prospective users before expanding scope.

## Project objectives

1. Give a solo researcher one place to track papers and their publication lifecycle.
2. Make manuscript and journal submission status, next action, and key dates easy to find and update.
3. Support citation metadata checks and turn selected reviewer comments into user-reviewed revision tasks, with manual paths for both.
4. Deliver a usable, narrow MVP within one month, then use feedback and usage measures to guide follow-up work.

## Requirements

### Functional requirements

For the core MVP, a user should be able to:

- Create, view, edit, and archive a research project or manuscript.
- Record title, short description, manuscript status, and optional dates; track journal-specific status/dates on submission records and next actions as revision tasks.
- Add and edit reference records with basic bibliographic fields and an optional DOI or URL; associate references with a project.
- Track journal submissions for a manuscript, including target journal, submission status, submission date, and decision/revision deadlines.
- Record reviewer comments; request an AI-assisted draft of actionable revision tasks, then review, edit, accept, or discard each suggestion. Manual task entry must remain available.
- Check a reference DOI against Crossref and view a metadata match or field differences before accepting corrections; manual reference entry remains available when lookup is unavailable or no DOI exists.
- See a dashboard of active manuscripts, submission statuses, revision tasks, and upcoming deadlines.
- Find their projects and references through basic text search or filtering.

**Stretch goal:** Export project tracking data in a simple portable format, only if the core workflows are complete within the month.

### Non-functional requirements

- **Usability:** Common tracking actions should be understandable without specialist training; forms should provide clear validation and empty states.
- **Reliability:** Saved records should persist across sessions, and destructive actions should be clearly indicated.
- **Privacy and data protection:** Collect only data needed for the tracking workflow. Tell users where data is stored and who can access it. Provide a way to delete a project and its associated records; define retention and account deletion behavior before launch. For AI reviewer assistance, send only the selected reviewer comment after clear disclosure and user action; do not use it for model training. Keep credentials server-side, minimize retention/logging, and provide manual task entry when AI is disabled or unavailable.
- **Security:** Use established authentication and access controls appropriate to the chosen deployment. For a hosted release, use encrypted transport and a platform that protects stored data; keep secrets out of source control. Do not expose one user's records to another.
- **Performance:** For an individual user’s modest collection, core lists and edits should feel responsive under ordinary network conditions.
- **Maintainability:** Keep the initial architecture small, document setup and key decisions, and prefer established libraries over custom infrastructure.
- **Accessibility:** Support keyboard operation, readable contrast, labels, and semantic page structure.

## Achievable MVP

### Include

- A simple single-user research workspace (or a minimal authenticated account if the selected stack makes it straightforward).
- Manuscript/project records and a simple per-manuscript journal submission record with status and key dates.
- Basic reference records linked to a project.
- Crossref DOI lookup with visible result/mismatch status and researcher-controlled updates; manual entry as fallback.
- Reviewer feedback with AI-assisted revision-task drafts that require researcher review, plus manual task creation.
- A dashboard/list view for active work, submission tracking, revision actions, and upcoming deadlines.
- Basic search/filter and a short setup/use guide.

### Defer

- AI-generated literature reviews, claims, manuscript summaries, or citation recommendations.
- Advanced PDF-based retrieval-augmented generation (RAG), full-text ingestion, and journal recommendations.
- Collaborative teams, roles, comments, and institutional administration.
- Direct journal submission, email/calendar integrations, and journal-specific workflow automation.
- Advanced analytics, mobile applications, and complex reference-manager import/export.

The MVP AI feature is limited to drafting revision tasks from one user-selected reviewer comment. Suggestions require researcher review and manual task entry remains available. PDF-based RAG, journal recommendations, and other AI writing features are deferred.

## Measurable success criteria

Use a five-person pilot if recruitment is feasible. If fewer people participate, report the actual denominator and treat results as directional; do not present a smaller sample as equivalent validation. If no pilot is possible, report user-facing criteria as unvalidated and use developer task walkthroughs only to check basic usability.

- At least 80% of pilot participants (4 of 5 in a full pilot) can create a manuscript, add a reference, and record a revision action without assistance; report numerator and denominator.
- At least 80% of pilot participants can create a submission record and locate its status and nearest deadline; report numerator and denominator.
- At least 80% can check a DOI against Crossref and correctly identify a match, mismatch, or unavailable result in a prepared walkthrough; report numerator and denominator.
- Among participants who consent to sending a selected comment to the configured AI provider, at least 80% can request task suggestions and edit, accept, or discard them; report the consented sample denominator. Manual task creation must work when AI is disabled or unavailable.
- At least 80% of pilot participants can identify the next action and nearest deadline for a selected manuscript in under 30 seconds during a walkthrough; report numerator and denominator.
- At least 80% of pilot participants say the workspace makes their publication tasks easier to track (simple post-use question; report numerator and denominator).
- No known data-loss defects in the pilot’s core create/edit/reopen workflows.
- The project can be installed and run from the documented setup instructions on the developer’s target environment.

These are proposed targets, not measured results. Record actual sample size, method, and outcomes before claiming success.

## Risks and constraints

| Risk or constraint | Response |
|---|---|
| One developer and one month make broad workflow automation unrealistic. | Keep AI to one selected reviewer comment at a time and DOI checks to Crossref metadata; defer all other integrations and model features. |
| User needs are assumptions without discovery interviews. | Conduct a few short interviews or workflow walkthroughs early; revise requirements from evidence. |
| Researchers may enter confidential or unpublished work. | Minimize collection, document storage, access, retention, and deletion behavior; send only a selected reviewer comment to the disclosed AI provider after explicit action; avoid real sensitive manuscripts in demos without informed agreement. |
| Citation metadata can be incomplete or wrong. | Compare DOI metadata to Crossref records but do not imply that a match proves full citation correctness; preserve manual review. |
| Deadline reminders can be missed if notifications are unreliable. | Make dates visible in the dashboard; defer external notifications until tested. |
| Scope can expand into a full reference manager or submission system. | Keep the MVP to tracking and organization, with explicit deferred features above. |
| Deployment, hosting, and stack have not yet been selected. | Choose low-setup options during design and verify costs, privacy, and operational effort before implementation. |
| Pilot recruitment may be limited. | Keep success criteria small and report the actual sample and limitations transparently. |

## Constraints and assumptions

- The project is a solo effort with a one-month delivery window.
- This document records the Understand stage. The project has since advanced through Plan into Build; Phase 1 (Application Foundation) is authorized, while later application phases remain out of scope until explicitly advanced.
- The MVP is intended first for an individual researcher, not a department or journal.
- Proposed platform, programming language, and hosting choices are recorded in `docs/02-plan.md`; the Next.js/TypeScript foundation is now initialized, while Supabase, hosting, and AI provider/model choices remain unimplemented or unverified for deployment.
- Crossref DOI checks and an AI provider for user-requested revision-task drafts are planned; no external calls or model usage have occurred. AI provider/model remain undecided until implementation choices are verified.

## Open questions for the next stage

- Which workflow is most painful: reference capture, deadline tracking, revision management, or manuscript status visibility?
- Is the first release expected to be local-first, hosted, or tied to an existing account system?
- What minimum citation fields and export format would users actually need?
- What data retention, deletion, and export expectations should the product meet, and will the initial release be hosted or local?

## Exit criteria for Understand

Move to the next lifecycle stage when the target user and core workflow are validated with a small number of prospective users, MVP scope is agreed, and technology/privacy choices are documented. Keep unresolved assumptions visible rather than presenting them as facts.

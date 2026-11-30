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
2. Make manuscript status, next action, target journal, and key dates easy to find and update.
3. Support practical reference and reviewer-feedback organization with clear user control.
4. Deliver a usable, narrow MVP within one month, then use feedback and usage measures to guide follow-up work.

## Requirements

### Functional requirements

For the core MVP, a user should be able to:

- Create, view, edit, and archive a research project or manuscript.
- Record title, short description, lifecycle status, target journal, next action, and optional due dates.
- Add and edit reference records with basic bibliographic fields and an optional DOI or URL; associate references with a project.
- Record reviewer comments and corresponding revision actions, and mark actions open or complete.
- See a dashboard of active projects, their current status, and upcoming deadlines.
- Find their projects and references through basic text search or filtering.

**Stretch goal:** Export project tracking data in a simple portable format, only if the core workflows are complete within the month.

### Non-functional requirements

- **Usability:** Common tracking actions should be understandable without specialist training; forms should provide clear validation and empty states.
- **Reliability:** Saved records should persist across sessions, and destructive actions should be clearly indicated.
- **Privacy and data protection:** Collect only data needed for the tracking workflow. Tell users where data is stored and who can access it. Provide a way to delete a project and its associated records; define retention and account deletion behavior before launch. Do not use user content for model training or send it to an external service unless the user is clearly informed and the use is explicitly enabled.
- **Security:** Use established authentication and access controls appropriate to the chosen deployment. For a hosted release, use encrypted transport and a platform that protects stored data; keep secrets out of source control. Do not expose one user's records to another.
- **Performance:** For an individual user’s modest collection, core lists and edits should feel responsive under ordinary network conditions.
- **Maintainability:** Keep the initial architecture small, document setup and key decisions, and prefer established libraries over custom infrastructure.
- **Accessibility:** Support keyboard operation, readable contrast, labels, and semantic page structure.

## Achievable MVP

### Include

- A simple single-user research workspace (or a minimal authenticated account if the selected stack makes it straightforward).
- Manuscript/project records with a small set of editable lifecycle statuses, target journal, next action, and dates.
- Basic reference records linked to a project.
- Reviewer feedback and revision-action tracking.
- A dashboard/list view for active work and upcoming deadlines.
- Basic search/filter and a short setup/use guide.

### Defer

- AI-generated literature reviews, claims, summaries, or citation recommendations.
- Automatic citation verification, full-text ingestion, or integrations with scholarly databases.
- Collaborative teams, roles, comments, and institutional administration.
- Direct journal submission, email/calendar integrations, and journal-specific workflow automation.
- Advanced analytics, mobile applications, and complex reference-manager import/export.

Any later AI feature must have a defined user benefit, a way to review its output, and an explicit plan for handling confidential manuscript text. The one-month MVP does not depend on model integration.

## Measurable success criteria

Use a five-person pilot if recruitment is feasible. If fewer people participate, report the actual denominator and treat results as directional; do not present a smaller sample as equivalent validation. If no pilot is possible, report user-facing criteria as unvalidated and use developer task walkthroughs only to check basic usability.

- At least 80% of pilot participants (4 of 5 in a full pilot) can create a manuscript, add a reference, and record a revision action without assistance; report numerator and denominator.
- At least 80% of pilot participants can identify the next action and nearest deadline for a selected manuscript in under 30 seconds during a walkthrough; report numerator and denominator.
- At least 80% of pilot participants say the workspace makes their publication tasks easier to track (simple post-use question; report numerator and denominator).
- No known data-loss defects in the pilot’s core create/edit/reopen workflows.
- The project can be installed and run from the documented setup instructions on the developer’s target environment.

These are proposed targets, not measured results. Record actual sample size, method, and outcomes before claiming success.

## Risks and constraints

| Risk or constraint | Response |
|---|---|
| One developer and one month make broad workflow automation unrealistic. | Prioritize the core tracking loop; defer integrations and AI features. |
| User needs are assumptions without discovery interviews. | Conduct a few short interviews or workflow walkthroughs early; revise requirements from evidence. |
| Researchers may enter confidential or unpublished work. | Minimize collection, document storage, access, retention, and deletion behavior; avoid real sensitive manuscripts in demos without informed agreement. |
| Citation metadata can be incomplete or wrong. | Treat entries as user-managed records; do not imply automated verification. |
| Deadline reminders can be missed if notifications are unreliable. | Make dates visible in the dashboard; defer external notifications until tested. |
| Scope can expand into a full reference manager or submission system. | Keep the MVP to tracking and organization, with explicit deferred features above. |
| Deployment, hosting, and stack have not yet been selected. | Choose low-setup options during design and verify costs, privacy, and operational effort before implementation. |
| Pilot recruitment may be limited. | Keep success criteria small and report the actual sample and limitations transparently. |

## Constraints and assumptions

- The project is a solo effort with a one-month delivery window.
- This is the Understand stage; implementation has not been authorized in this plan and no application code is included.
- The MVP is intended first for an individual researcher, not a department or journal.
- Platform, programming language, hosting, and any model provider are undecided.
- No external services or model usage are assumed.

## Open questions for the next stage

- Which workflow is most painful: reference capture, deadline tracking, revision management, or manuscript status visibility?
- Is the first release expected to be local-first, hosted, or tied to an existing account system?
- What minimum citation fields and export format would users actually need?
- What data retention, deletion, and export expectations should the product meet, and will the initial release be hosted or local?

## Exit criteria for Understand

Move to the next lifecycle stage when the target user and core workflow are validated with a small number of prospective users, MVP scope is agreed, and technology/privacy choices are documented. Keep unresolved assumptions visible rather than presenting them as facts.

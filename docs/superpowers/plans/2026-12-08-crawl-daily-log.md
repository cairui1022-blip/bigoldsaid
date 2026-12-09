# Daily Crawl Log Implementation Plan

> **For agentic workers:** Implement in order, using a failing regression before each behavior change.

**Goal:** Make a Beijing day's crawl, publication, exceptions, and retries visible to administrators, and prevent interrupted runs or unverifiable dates from looking successful.

**Architecture:** Keep runs and their per-person checkpoints in PostgreSQL. Use the run log as the source of truth for the scheduled-day decision, and the existing administration panel for history. The frontend reuses current routes and auth.

**Tech Stack:** Bun, Node 22+, PostgreSQL/Drizzle, Express, React, node:test, existing browser journeys.

**Spec:** P0/P1 fixes selected in chat and the follow-up request for daily crawl/sync logs.

## Global Constraints

- No SMS login changes. Source quotation plus independently verified publication date can still publish without human approval in the default mode.
- Historical gaps remain unknown; do not record fictitious platform coverage or disclose raw provider/database errors and URLs with query credentials.
- No live provider calls, production database access, push, or deployment for verification.

## Review Focus

- Beijing midnight is an inclusive lower, exclusive upper bound for runs by actual start time.
- Only the current worker can leave a live run; interrupted work retries only unfinished people, including across days, and does not advance the cursor early.
- An interruption between writes cannot leave a published viewpoint without its candidate audit record.
- An empty bulk approval never selects hidden rows; polls must revalidate and late history responses must not overwrite a new date.
- Public briefing separates no scheduled record from successful no-publication; notebook fetch errors do not masquerade as an empty account.

## Tasks

- [x] **Job correctness:** Add regressions for recovery, scoped reattempts, and original-source date validation. Commit each automatic publication with its candidate audit and counter; keep manual approval and its audit transactional.
- [x] **Daily logs:** Add `GET /api/admin/auto-crawl/logs` and the date-filtered history section, including per-attempt details and live refresh. Test the boundary at Beijing midnight, stable pagination, authorization, and source-check display.
- [x] **Public UX and local release checks:** Separate the selected day's scheduled outcome from latest auto-publication; acknowledge only displayed unread IDs; keep cloud notebook data on read failure and offer retry. Run TypeScript checking, the production build, and all local regression suites.

## Verification and Release Gate

- Local: `bun run lint` and `bun run build` passed. Node regressions 126/126; production HTTP delivery 13/13; fixture-backed Chromium journeys 29/29. No live provider, account, or production database used.
- Pre-production, still required: upgrade an isolated copy of an old schema, verify PostgreSQL session ownership with two instances and connection loss, verify publication and review rollback, and check real search-completion metadata with non-production credentials. Follow the scheduler cutover steps in the README; the previous release does not participate in the new lock.

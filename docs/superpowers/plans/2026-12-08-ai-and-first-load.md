# AI Reliability and First Load Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax.

**Goal:** Implement the agreed P0 reliability and P1 frontend delivery fixes on a local branch.

**Architecture:** Keep DeepSeek first with bounded retries and Gemini failover, and cache only the encrypted setting. Precompress fingerprinted JS/CSS at build time, keep deep links, and optimize packaged portraits without changing database URLs.

**Tech stack:** Node 22, Bun, Express, React, Vite, PostgreSQL, node:test and browser journeys.

**Spec:** Prior review's P0/P1 items and the user's selection of both in chat.

## Global Constraints

- No SMS verification or login-flow change; keep the existing AI providers and deployment platform.
- Do not weaken original-source validation or defer verified candidates to manual review.
- No production credentials, deployment, push or merge in this implementation.

## Review Focus

- Bad ciphertext or a failed settings read does not block Gemini or the non-AI routes.
- Cache is bounded in time; a pending read cannot reintroduce an already removed secret.
- A permanent DeepSeek failure does not retry. An unreadable source stays unreadable; provider fallback never bypasses original-source checks.
- Quota rejects a link operation before any provider call if fewer than two units remain.
- `gzip;q=0`, WebP rejection, HTML revalidation, a missing chunk and admin deep links all behave sensibly.

## Task 1: AI resilience and usage

- [x] Add failing `tests/textAi.test.ts` cases on the provider gateway with mocked I/O and `tests/clipperBudget.test.ts` quota admission cases. Observe their expected failures.
- [x] Modify `src/lib/deepseek.ts` (ciphertext cache and retryable errors) and `src/lib/gemini.ts` (safe availability and one retry then failover within the request budget); do not change caller signatures.
- [x] In `server.ts`, admit validated paste/link requests at one/two units; optional embeddings stop at quota without failing ingestion. Regressions exercise admission and a successful paste without embeddings.

## Task 2: Production delivery and avatars

- [x] Add failing HTTP tests for encodings/cache and production browser journeys for lazy routes. Check portrait format, dimensions and fallback URL.
- [x] Emit gzip from the final written JS/CSS bytes, after Vite rewrites dynamic preload references. Build size-bounded WebP and JPEG production copies; negotiate compressed assets in Express.
- [x] Lazy load non-home routes, admin and dialogs in the user and admin workspaces. Provide localized loading and recovery while preserving deep links and browser history.
- [x] Rebuild, compare homepage JavaScript and portrait bytes, and run full Node tests, type check, production HTTP checks and browser journeys.

## Task 3: Review and finish

- [x] Independently review full diff against this plan and address material findings. Re-run verification after changes.
- [x] Make a local commit. Keep the branch without pushing, merging or deploying.

**Final review fixes:** Blank or malformed discovery now falls back and, if neither provider succeeds, releases the scheduled slot for retry. A valid `[]` still counts as a completed search. Settings snapshots expire based on read start, and retries check the current credential generation. Production emits optimized aliases for the 20 legacy avatar URLs, using the bundled illustration for one zero-byte legacy file. The README documents using the project's standalone Node for the Sharp build.

**Local verification:** Clean source snapshot installed from the Bun lockfile and built with standalone Node 24. Type check passed; 101 Node regressions, 9 production HTTP tests, and 22 browser journeys passed. All 27 gzip sidecars matched their final assets, and all 104 served portrait pairs were at most 256 px in either dimension. Real PostgreSQL, provider credentials, live scheduled X/media coverage, and the Linux deployment build remain preproduction checks.

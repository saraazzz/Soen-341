# Sprint 4 release checklist

## Production verification after PR #103 — November 30

- Merged revision `b21ceaa` deployed successfully as `EnVex1Misvz8tBSzWZHybPujiQ7G` at https://careerconnect-soen341-ten.vercel.app . The startup crash is resolved.
- Live checks: `/health/live` and `/health/ready` return 200; `/api/jobs` returns 200; anonymous `/api/profile`, `/api/resumes`, `/api/profile/resume`, and `/api/internal/maintenance` return 401. Encoded legacy resume URL `/uploads/private%2epdf` returns 403. Storage configuration reports the R2 upload limit of 1,572,864 bytes.
- Homepage currently returns `Cannot GET /`: Express's relative static directory resolves from the wrong working directory on Vercel. Local follow-up uses the absolute public directory and tests import from the repository root, homepage/login/script delivery, and private-file blocking. The 196-test Jest suite passed after the code fix; all three updated Vercel-entry tests then passed after adding the new case.
- Follow-up commit/merge/redeployment is required. Hosted registration/login, posting close/reopen persistence, AI, uploads, and redeployment persistence are not yet verified. Do not close #44 yet.

## First deployment result — November 30

- Vercel production build of main `4f512b1` completed, but the homepage returned HTTP 500 (`FUNCTION_INVOCATION_FAILED`). Runtime logs identify Multer creating `public/uploads/` synchronously during module import (`ENOENT`). The website is not release-ready.
- Local fix: create the absolute local avatar directory only when a local upload happens. R2 routes do not need this directory. The Vercel entry regression test now rejects startup directory creation. All 196 Jest tests pass on Node 22 after the fix. Commit/push/review/merge and redeployment are pending.
- Production domain: https://careerconnect-soen341-ten.vercel.app . Initial deployment ID: `8nmH2S2MLiMrG4LAmZuVbyAXbwzj`.
- All 17 environment variables were saved by Sara, but Vercel displays them as Config for Production and Preview. Restrict production credentials to Production and protect credential values as Secret; editing prompts email verification. No credential values were revealed during inspection.
- The #44 follow-up `43c4489` is pushed to `sara-sprint4-release` but was not in deployed main. Keep #44 open until the integrated release passes live verification.

## Hosted setup evidence — November 30

- Created the previously absent TiDB `recruiting_website` database using the reviewed base schema (reset statements omitted), migrations 001–007 including both 004 files, and `deployment/sessions.sql`. Every file completed successfully.
- All ten read-only hosted schema checks passed: accounts, employer/seeker profiles, skills, postings, applications, notifications, matching profiles, resume builder, and sessions.
- The private ignored `.env.hosted` now selects the application database; production session/maintenance secrets and R2 mode are prepared. Gemini credentials are still missing.
- Created Vercel Hobby project `careerconnect-soen341` under `soen-341-team-2026`, linked to `saraazzz/Soen-341`, root `new_code`, Express preset. No production deployment or environment import has been completed yet.
- Database feature/persistence testing, Vercel environment setup, deployment, and live acceptance remain pending. Schema checks alone do not prove feature behavior.

## Current remaining work — November 30

This section supersedes older pending-merge and account-setup notes below. PRs #99 and #102 have been merged. R2 integration, MySQL sessions, deployment configuration, and the session-driver dependency fix are implemented; the live application release is still pending.

- [ ] Sara: manually commit/push the #44 reopen follow-up and obtain review/merge. The original acceptance test explicitly requires closing **and reopening**, while PR #85 implemented archiving only. The local follow-up adds an owner-only reopen route and page control; expired deadlines must be extended or removed before reopening. Node 22 validation: 196 Jest tests plus 45 Node tests passed (241 total), including 10 new API/page tests. These use mocked database/API responses, not a live persistence check.
- [ ] Sara + Angelina: review and import the application schema into TiDB, record applied migrations, set the hosted database name to `recruiting_website`, and run the database preflight. Do not apply migrations to `sys`.
- [ ] Sara: configure Vercel production secrets, private R2 storage, HTTPS sessions and maintenance; deploy the reviewed main revision using `new_code` and Node 22.
- [ ] Sara + team: execute the hosted browser checklist below. For #44, archive a fictional posting, refresh to confirm closure, reopen it, refresh to confirm it stays open, verify seeker search/application behavior, and confirm another recruiter cannot change it. Close #44 only after recording that evidence.
- [ ] Sara: redeploy and verify accounts, sessions, applications, avatars and both kinds of resumes survive; confirm logout stays effective and maintenance runs.
- [ ] Sara + team: record the final URL, deployed revision, results, limitations, backup/rollback plan, and required submission/demo evidence.

Feature-owner support: Angelina verifies schema/permissions; Elfy verifies AI feedback; Ayza verifies AI matching; Tasneem verifies notifications; Aminata verifies final CI/static-analysis evidence. Sara coordinates deployment and cross-feature checks.

> **Current integration status — November 30:** Latest main (`dd78158`) and Angelina's reviewed fixes (`74ed3b2`) have been combined with Sara's release changes locally. The pending merge preserves MySQL sessions/TLS, R2 storage, local private-file protections, resume-builder ownership, and the shared AI reader/rate limit. Local Node 24 validation passed 186 Jest tests plus 45 Node tests (231 total). This supersedes earlier entries below saying these branches still need code integration. PR #99 was merged into main as `389db93`; no production deployment or hosted acceptance test is claimed.
>
> **Deployment follow-up — November 30:** The session library now uses the same mysql2 3.24.6 as the app, enforced by a scoped dependency override and corrected lockfile. A clean install confirms deduplication. All 231 tests pass on Node v22.23.5 (186 Jest + 45 Node). `npm audit --omit=dev` reports zero vulnerabilities; 18 moderate development-tool dependency entries remain. These findings supersede the earlier unresolved production-driver advisory below. The dependency fix awaits Sara's manual commit.
>
> Still pending: reviewed TiDB schema import, Vercel production configuration, live AI/browser checks, and persistence after redeployment. SQL migrations were reviewed but not executed as part of this merge.

Submission: November 30. This is an execution checklist, not a claim that deployment has passed. Sara records the final evidence with the relevant feature owner.

## Evidence already collected

- Base reviewed: `e8eef1e`; Sara's completed local commits: `61d0fb6` and `8e1817d`.
- November 25: an isolated copy of latest main (`ecfb5f9`) plus Sara's deployment changes passed 19 Jest suites / 143 tests and 42 Node tests (185 total) on Node v22.23.5. This is a compatibility check, not a merge into Sara's branch, and excludes Angie's pending PR. Vercel's actual hosted build still needs verification.
- The subsequently added R2 client passed 8 targeted tests on Node 22. This was the initial client-only evidence; see the November 26 integration evidence below.
- Separate isolated MySQL check passed: missing session table rejected, login survived a session-store restart, logout invalidated the saved session. The application database was not modified.
- November 26: live TiDB login/TLS and the read-only R2 bucket access check passed. TiDB's application database is not yet created; R2's dashboard confirms public access disabled. No application data or files were written by these checks.
- Hosted TiDB schema/feature checks, Vercel build/restart, live Gemini requests, integrated-release checks, and the browser release checks below have not been run.
- Follow [VERCEL_SETUP.md](VERCEL_SETUP.md) for the preferred stack and [SPRINT4_HANDOFF.md](SPRINT4_HANDOFF.md) for each teammate's remaining work.

- November 26: R2 integration implemented; live synthetic upload/copy/read/signed-download/delete passed with dummy objects only. Hosted application/browser acceptance remains pending.

## Before publishing

- [ ] Sara: finish account connections for the selected Vercel/TiDB/R2 stack; confirm quotas through evaluation. Git remote now points to the transferred repository under `saraazzz`. No paid upgrade.
- [ ] Sara: review changes and manually commit/push the release branch; integrate through the team's review process.
- [ ] Angie: finalize migrations, resolve schema naming/004 numbering tracking and resume-builder table differences; verify preservation of existing records.
- [ ] Angie + Sara: agree durable file storage and configure private profile resumes, application snapshots, avatars, and temporary uploads.
- [ ] Angie: protect profile resume downloads with authentication and ownership checks.
- [ ] Angie (submitted in PR at `65e6f4a`, review fixes pending): protect resume-builder list/read/create/update endpoints. Move the router after sessions and verify logged-in/anonymous/cross-user behavior. Sara verifies the integrated release.
- [ ] Elfy + Ayza + Angie: update both AI resume readers to use the final storage helper.
- [ ] Sara: configure HTTPS, proxy trust, MySQL TLS as applicable, sessions table, session secret, Gemini key, and health check.
- [ ] Aminata/team: run the agreed CI/static analysis on the integrated release revision; record results.

## Hosted browser acceptance

Use two seekers (A/B) and two employers (A/B) in separate browser sessions, with fictional resumes R1/R2. Record PASS/FAIL and evidence for each row; a checkbox alone is not execution evidence.

| Check | Expected result | Result / evidence |
| --- | --- | --- |
| Health | `/health/live` and `/health/ready` return 200; no credentials in responses | Not run |
| Account lifecycle | Register/login for both roles, navigate protected pages, logout denies protected API access | Not run |
| Ownership | Seeker B cannot list/read/change A's builder resumes or download A's private resume; unauthenticated requests denied | Not run |
| Recruiter authorization | Employer A can access applications to A's jobs; B cannot access those private documents | Not run |
| Profiles/uploads | Allowed fictional file uploads and avatar changes work; invalid/oversized files rejected according to the final upload policy | Not run |
| Immutable application | Apply using R1, replace profile with R2; submitted application still serves R1 | Not run |
| Application/status | Submit once, duplicate rejected correctly; employer status change appears in seeker tracker and analytics | Not run |
| Closed posting race | Open application page, archive posting elsewhere, submit; page explains closure rather than duplicate application | Not run |
| Deadline | Expired posting cannot receive applications; existing application remains visible | Not run |
| AI feedback | Authorized seeker receives feedback from the stored resume; missing resume/provider failure handled visibly | Not run |
| AI job matching | Authorized seeker receives matching results for open jobs; archived/expired jobs excluded | Not run |
| Notifications | Application/status/deadline behavior agrees with Tasneem's implemented feature requirements | Not run |
| Real redeploy | While logged in, redeploy same secret/database/storage; login, accounts, applications, avatars, and resumes survive | Not run |
| Logout persistence | Reusing the logged-out session after restart does not restore access | Not run |
| Mobile and second browser | Main registration, browsing, apply, and recruiter flows remain usable | Not run |

## Suggested remaining meetings

1. November 25–26, 20 minutes: Sara and Angie agree hosting/storage/schema; feature owners confirm integration dependencies. Record exact responsibilities and blockers.
2. November 27–28, 30 minutes: whole-team integration check on the deployed candidate; execute the cross-account and restart scenarios, assign failures.
3. November 29, 30 minutes: final demonstration rehearsal, verify evidence/report/video requirements against the Sprint 4 PDF, confirm submission owner and backup plan.

Use short asynchronous updates between meetings: completed task, blocker, next action. These dates are a proposal, not meetings already booked. Leave November 30 for final verification and submission.

## Release record (fill after deployment)

- Public URL: pending
- Deployed commit: pending
- Hosting owner and free quota checked: pending
- Database migration filenames/date: pending
- File storage and retention verified: pending
- Browser testers/date: pending
- AI checks completed by: pending
- Known failures and owners: pending
- Previous working revision and backup location (no secrets): pending
- Submission evidence/report/demo owner: pending

## Dependency audit follow-up

November 26: npm audit reports 20 affected dependency entries (19 moderate, 1 high). The high advisory is the nested mysql2 3.10.2 used by express-mysql-session, not the app's direct mysql2 3.24.6 or the new AWS packages. A package override did not refresh the locked nested copy and was reverted; no fix is claimed. Resolve and retest session persistence before deployment. Remaining moderate entries largely involve the Jest toolchain. Do not blindly apply npm audit fix --force, which proposes major downgrades.

## R2 integration test record

November 26: current Sara branch plus uncommitted integration passes 22 Jest suites / 123 tests and 42 Node tests (165 total) on local Node 24.22.0. This is not a test of latest main plus Angie; run that combined revision on deployment Node 22 before release. Live synthetic R2 upload/copy/read/signed download/delete passed. Browser tests and real Gemini calls were not performed.

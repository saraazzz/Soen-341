# Sara Azmoon — Sprint 4 Individual Contribution Log

**Project:** CareerConnect — Job Search and Application Tracking Platform  
**Course:** SOEN 341 — Software Process  
**Total Estimated Time Spent:**

## Contribution Overview

During Sprint 4, my contributions focused on deploying CareerConnect, setting up the shared hosted database and persistent storage, integrating teammate changes, fixing deployment and posting-management problems, verifying the live application, and maintaining project documentation and GitHub tracking.

I used Codex/ChatGPT for implementation, debugging, testing, review assistance, and documentation. I requested explanations, reviewed results, made project decisions, and handled commits, pushes, and merges manually. I also authorized AI-assisted updates to GitHub issues and the project board.

## Detailed Contribution Log

| # | Contribution | Date | Time Spent | Description | Related Evidence |
|---|---|---|---|---|---|
| 1 | Sprint Planning and Team Coordination | November–December 3 |3h | Reviewed remaining work, organized responsibilities, and coordinated hosting, database, storage, and feature-integration dependencies with teammates. Selected Vercel, TiDB, and Cloudflare R2 within the agreed budget constraints. | Sprint 4 meeting minutes; deployment documentation |
| 2 | Production Configuration and Persistent Sessions | November 25–30 | 4.5h| Prepared environment-based deployment settings, database connections, health checks, and persistent MySQL sessions. Corrected the session database dependency and verified compatibility with Node 22. | [PR #99](https://github.com/saraazzz/Soen-341/pull/99), [PR #102](https://github.com/saraazzz/Soen-341/pull/102) |
| 3 | Private Cloudflare R2 Storage Integration | November 26–30 | 4.5h| Integrated persistent cloud storage with uploads and document access, including private resumes and signed downloads. Coordinated storage behavior with Angelina's ownership/protected-route changes and the AI readers. | PR #99; R2 integration and release-check records |
| 4 | Shared TiDB Database Setup | November 30–December 1 | 2.5h| Set up the hosted application database, imported the reviewed schema/migrations and sessions table, and verified ten schema preflight checks. Coordinated with Angelina on database requirements; her migration/access-control implementation remained her contribution. | [Issue #113](https://github.com/saraazzz/Soen-341/issues/113); `new_code/RELEASE_CHECKLIST.md` |
| 5 | Vercel Deployment and Runtime Fixes | November 30–December 1 | 3.5h| Connected the repository to Vercel, configured the hosted application, and deployed the integrated release. Fixed startup directory creation and frontend file-path failures that prevented the hosted website from working. | [PR #103](https://github.com/saraazzz/Soen-341/pull/103), [PR #104](https://github.com/saraazzz/Soen-341/pull/104), [Issue #114](https://github.com/saraazzz/Soen-341/issues/114) |
| 6 | Posting Reopening and Application Feedback | November 25–December 1 | 2h| Added owner-protected reopening to complete the close/reopen requirement from #44. Improved application feedback when a posting becomes unavailable and verified the hosted posting-management flow. | PRs #99 and #103; [Issue #44](https://github.com/saraazzz/Soen-341/issues/44) |
| 7 | Pull-Request Review and Integration | Throughout Sprint 4 | 3h| Reviewed Angelina's security/database PR, communicated findings involving session order, private resumes, and AI integration, and checked fixes. Resolved overlapping changes while preserving teammates' work. Reviewed CI/testing changes and distinguished report claims from verified evidence. | [PR #95](https://github.com/saraazzz/Soen-341/pull/95), PR #99, [PR #110](https://github.com/saraazzz/Soen-341/pull/110) |
| 8 | Hosted Permissions, AI, and Persistence Verification | December 1–3 | 2h| Coordinated and reviewed AI-assisted live API/browser checks for access restrictions, private documents, both AI features, and persistence across redeployment. Verified real AI responses without claiming ownership of teammates' AI implementations. | [Issue #115](https://github.com/saraazzz/Soen-341/issues/115); release checklist and handoff |
| 9 | Final Acceptance Testing and Evidence | December 2–3 | 2.5h| Verified search/filtering, duplicate prevention, saved statuses, application details, dashboard counts, skill-tag persistence, and reminder/read-state behavior using fictional data. Recorded results, corrected incomplete-action assumptions, and cleaned up temporary test data. | Issues #45, #46, #48–#50, #53, #55, #56, #58 and #61 |
| 10 | GitHub Project, Milestones, and Scope Records | December 1–3 | 2h| Organized retrospective sprint tracking and completion evidence. Closed verified checks, documented agreed exclusions, and corrected partially implemented tests so delivered work received credit without claiming omitted requirements passed. Converted three completed draft cards into repository issues. | Project board; sprint milestones; issues #113–#115; scope notes in #46, #55 and #58 |
| 11 | Sprint 4 Meeting Documentation | November 20–December 3 |2h | Compiled first-person records for the November 20, November 26, December 1, and December 2 meetings. Confirmed attendance, times, progress, handoffs, and decisions, and corrected uncertain claims about the static-testing demonstration. | `minutes/sprint-4/` |
| 12 | Release Documentation and Presentation Preparation | Throughout Sprint 4 | 2h| Prepared deployment guidance, release/handoff evidence, AI usage documentation, commit/PR descriptions, and short explanations for the TA. Prepared my presentation role covering milestones, the project board, and a decision from the meeting minutes. | `new_code/VERCEL_SETUP.md`, `new_code/RELEASE_CHECKLIST.md`, `new_code/SPRINT4_HANDOFF.md`, `AI_Log/Sara/Sprint4 AI Usage Log.md` |

**Total Time:** 33.5h

## Implementation Evidence

- **PR #99:** Deployment configuration, persistent sessions, R2 integration, and integration with teammate security work.
- **PR #102:** Session database dependency correction and Node 22 validation.
- **PR #103:** Posting reopening and Vercel startup fixes.
- **PR #104:** Frontend file-path correction for Vercel.
- **Issues #113–#115:** Retrospective completion records for database setup, deployment, and hosted verification.
- **Live website:** https://careerconnect-soen341-ten.vercel.app
- **Additional evidence:** Release checklist, handoff records, acceptance-issue results, meeting minutes, and AI usage log. Some documentation was prepared locally for my manual review and commit.

## Challenges and Resolutions

**Persistent hosting:** Local upload folders and memory-only sessions were unsuitable for the chosen deployment. I integrated private R2 storage and database-backed sessions, then verified persistence across redeployment.

**Vercel runtime failures:** A successful build initially led to runtime errors. Startup directory creation and frontend paths were corrected, followed by hosted checks.

**Shared integration changes:** Storage, access control, and AI readers depended on one another. I coordinated with feature owners and preserved their changes while resolving conflicts and reviewing regressions.

**Accurate completion and attribution:** Some acceptance tests combined working features with excluded requirements. I clarified the final scope for search results, application details, and reminders, while explicitly deferring pagination, salary display, and reminder dismissal. Implementation and final testing credits were distinguished.

## Outcome and Validation Limits

My Sprint 4 work brought the integrated application online with a shared database, persistent sessions, and private cloud storage. I also completed posting reopening, supported teammate integration, recorded live acceptance evidence, and organized project and meeting documentation.

The recorded checks are evidence for the tested revisions and scenarios, not proof that every later change or device passed. Real-phone acceptance, automatic scheduled-maintenance evidence, and some final configuration/documentation checks remained unconfirmed in the reviewed records. AI feature implementation, notification implementation, teammate UI work, and CI ownership are credited to their respective contributors.

AI assisted with coding, debugging, test execution, review, and drafting. I directed the work, supplied configuration and meeting information, reviewed results, corrected scope and attribution, coordinated with teammates, and managed GitHub delivery.

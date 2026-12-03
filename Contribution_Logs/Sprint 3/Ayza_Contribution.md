# Ayza Waris — Sprint 3 Individual Contribution Log

**Project:** CareerConnect — Job Search and Application Tracking Platform
**Course:** SOEN 341 — Software Process
**GitHub Username:** `zayum20`
**Total Estimated Time Spent:** 11h

## Contribution Overview

During Sprint 3, my work covered the job-seeker side of applications: keeping the resume that was submitted with each application, an application details page, and dashboard statistics for application activity.

At the November 5 kickoff I was assigned application resume linking, seeker application history, status counts, and application activity statistics. I used Cursor to implement that work, reviewed the result, and committed it. I demonstrated it on November 11. On November 15 the team decided to keep the existing statistics and leave extra dashboard graphs out of Sprint 3.

## Detailed Contribution Log

| # | Contribution | Date | Time Spent | Description | Related Evidence |
| 1 | Submitted resume linking | November 9 | 3h | Stored a copy of the resume used on each application, so replacing the profile resume does not change older applications. Added migration `002_link_submitted_application_resumes.sql` and the private application-resumes folder. | [Commit `a3551b5`](https://github.com/zayum20/Soen-341/commit/a3551b5), `new_code/server/application-resumes.js` |
| 2 | Application details | November 9 | 2h | Added the application details page so a seeker can open a submitted application and see its information. Connected it from My Applications and the job page. | [Commit `a3551b5`](https://github.com/zayum20/Soen-341/commit/a3551b5), `new_code/public/application.html`, `new_code/public/application.js` |
| 3 | Seeker dashboard statistics | November 9–11 | 2.5h | Added status counts and weekly application activity to the seeker dashboard. This was the Sprint 3 delivery for the seeker application dashboard. | [Commit `a3551b5`](https://github.com/zayum20/Soen-341/commit/a3551b5), `new_code/server/application-metrics.js`, `new_code/public/Dashboard.js`, [US-11, #26](https://github.com/zayum20/Soen-341/issues/26) |
| 4 | Tests, migration notes, and demo script | November 9–11 | 2h | Added automated tests for the resume link, the metrics, and the Sprint 3 acceptance checks. Updated the migration notes, added a demo seed script, and wrote the Sprint 3 demo steps. | `new_code/test/application-resumes.test.js`, `new_code/test/application-metrics.test.js`, `new_code/test/sprint3-acceptance.test.js`, `new_code/SPRINT3_DEMO.md` |
| 5 | Demonstration and dashboard scope | November 11 and November 15 | 1.5h | Demonstrated the application and seeker-dashboard work at the November 11 progress review. After the November 15 discussion, the team kept this statistics presentation and did not add extra graphs in Sprint 3. | [November 11 minutes](minutes/sprint-3/2026-11-11-progress-review.md), [November 15 minutes](minutes/sprint-3/2026-11-15-final-follow-up.md) |

**Total Time:** 11h

## Implementation Evidence

- **[Commit `a3551b5` — Keep each submitted resume attached to its application](https://github.com/zayum20/Soen-341/commit/a3551b5):** 23 files, including the resume copy, application details page, dashboard counts, migration 002, tests, and the demo script.
- **Assignment:** [November 5 kickoff](minutes/sprint-3/2026-11-05-kickoff.md).
- **AI use record:** `AI_Log/Ayza/.gitkeep`, Entry 3.

## Challenges and Resolutions

**Older applications and a new resume:** A later profile resume upload would have changed the resume shown for earlier applications. Each application now keeps the resume that was submitted with it.

**Dashboard scope:** The team asked whether more graphs should be added. The dashboard already showed application statistics, so Sprint 3 kept that presentation.

## Summary

My Sprint 3 work lets a job seeker open an application, see status counts and weekly activity, and keep the resume that belonged to that application. I demonstrated the result on November 11, and the team kept that dashboard presentation for the sprint.

Cursor assisted with the implementation. I reviewed the pages, routes, and tests, then committed the result as `a3551b5`.

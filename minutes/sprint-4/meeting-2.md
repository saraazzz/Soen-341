# Sprint 4 — Meeting 2 — November 26, 2026

**Project** CareerConnect — SOEN 341, Fall 2026  
**Minutes maintained by** Sara Azmoon  
**Record note** I prepared these minutes retrospectively from our discussion and demonstrations and added the repository references afterward.

## Meeting details

- **Format** In person, after the lab
- **Time** 7:15–7:30 p.m. Eastern Time (15 minutes)
- **Present** Sara, Angelina, Ayza, Tasneem, Ariane (Elfy), Aminata
- **Absent** None

## Purpose

We met to review progress on the tasks I distributed on November 20, discuss deployment and database integration, see the second AI feature, and redistribute work. Our target from the previous meeting was for everyone to have completed at least 50% of their assigned tasks.

## Demonstrations and progress

We had all reached at least 50% completion of our assigned tasks, meeting the target from November 20.

| Member | Update |
| --- | --- |
| Sara (me) | I had selected Vercel for hosting, TiDB for our shared database, and Cloudflare R2 for persistent file storage. |
| Angelina | Was working on the database and had pushed her code. Conflicts remained to be resolved. |
| Ayza | Demonstrated the Gemini AI feature and explained how teammates should add the API key to their own local environment configuration. |
| Tasneem | Reported completing her assigned work. She asked for additional tasks because her workload had been light. She took on the sign-up and login pages and part of the job-seeker UI, including the dashboard, Jobs, My Applications and Job Matches pages. This did not include every job-seeker page. |
| Ariane (Elfy) and Aminata | Both attended and had reached the shared 50% target. Their more detailed individual updates still need to be added to this record. |

## Decisions

- We would proceed with the Vercel, TiDB and Cloudflare R2 deployment approach I had selected.
- We needed to resolve the conflicts affecting Angelina’s pushed work before completing integration.
- We would configure the Gemini API key in our own local environment files using the setup Ayza explained.
- Tasneem would take on the sign-up and login pages and part of the job-seeker UI after finishing her original assignment, including the dashboard, Jobs, My Applications and Job Matches pages.

## Follow-up actions

| Owner | Action | Target |
| --- | --- | --- |
| Sara (me) | Continue my deployment setup and coordinate database and storage integration. | Sprint 4 integration |
| Angelina, with the affected feature owners | Resolve the conflicts and complete the database integration work. | Before final integration |
| All members using the AI feature locally | Add the Gemini key to their own local environment configuration following Ayza’s explanation. | Before local AI verification |
| Tasneem | Work on the additional UI tasks and present progress. | Next progress review |

## Subsequent update

The conflicts were fixed after this meeting. I have included that outcome here as a later update.

## Related work

- [November 20 planning meeting](2026-11-20-kickoff.md).
- Database migrations, resume ownership and protected access — [PR #95](https://github.com/saraazzz/Soen-341/pull/95).
- Deployment and persistent storage integration — [PR #99](https://github.com/saraazzz/Soen-341/pull/99).

## Next meeting

December 1, 2026, on Discord. See the [GitHub and integration review](2026-12-01-integration-review.md).

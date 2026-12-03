# Sprint 4 — Meeting 1 — November 20, 2026

**Project** CareerConnect — SOEN 341, Fall 2026  
**Minutes maintained by** Sara Azmoon  
**Record note** I prepared these minutes retrospectively from our meeting and the task assignments I distributed. I added repository links for reference.

## Meeting details

- **Format** Online, Discord
- **Time** 8:15–approximately 8:35 p.m. Eastern Time (approximately 20 minutes)
- **Present** Sara, Angelina, Ayza, Tasneem, Ariane (Elfy), Aminata
- **Absent** None

## Purpose

We met to plan Sprint 4 and distribute the remaining work for CareerConnect, building on what we had developed in the previous sprints.

## Agreed responsibilities

All six of us attended. I distributed the following responsibilities:

| Owner | Workstream |
| --- | --- |
| Sara (me) | I took responsibility for online deployment and release integration: hosting setup, the shared database connection, persistent file/session storage, coordination with feature owners, and verification of the integrated website. I would also maintain our sprint planning and meeting records. |
| Angelina | Database consistency and migrations; authentication and ownership checks for profiles and saved resumes; protected resume access and upload handling. Coordinate database and storage requirements with me. |
| Ayza | Second AI feature: job matching based on the job seeker’s profile, preferences and resume. Integrate the feature with the application and coordinate its configuration and testing. |
| Ariane (Elfy) | Existing AI resume-feedback functionality: review integration, resume reading, feedback quality and error handling. Coordinate with the database/storage work so authorized resumes remain accessible to the feature. |
| Tasneem | Review notifications and reminders, contribute to final interface improvements, and support feature documentation and demonstration preparation. |
| Aminata | Coordinate automated tests, acceptance-test tracking and continuous integration. Check the integrated project and report failures to the relevant feature owners. |

## Scope and review plan

We focused on planning and task distribution across deployment, database and resume-access integration, the second AI feature, testing and final presentation preparation.

We carried online hosting and deployment forward from Sprint 3. Our Sprint 4 submission target was November 30, 2026. We expected everyone to complete **at least 50% of their assigned tasks by the next meeting** and be ready to show their progress.

We had not yet recorded our final hosting choice at this meeting. I document that choice and the later integration updates in the following meeting records.

## Follow-up actions

Our shared checkpoint was at least 50% completion of each member’s assigned tasks by the next progress meeting.

| Owner | Action | Target |
| --- | --- | --- |
| Angelina and me | Coordinate hosting, database and resume-storage requirements before integrating overlapping changes. | During Sprint 4; exact checkpoint to confirm |
| Ayza and Ariane (Elfy) | Continue their respective AI features and coordinate integration requirements with the deployment and access-control work. | During Sprint 4; exact checkpoint to confirm |
| Tasneem | Continue assigned notification/interface work and prepare it for review. | During Sprint 4; exact checkpoint to confirm |
| Aminata | Prepare and run the relevant tests and CI checks as feature changes become available. | During integration |
| All members | Complete at least 50% of their assigned tasks and bring progress, remaining work and blockers to the next meeting. | Next progress meeting |

## Related work

I added these links while preparing the minutes to connect our assignments to the relevant work.

- Profile and resume management — [US-03, #11](https://github.com/saraazzz/Soen-341/issues/11) and [US-04, #12](https://github.com/saraazzz/Soen-341/issues/12).
- Job posting and application workflows — [US-05, #13](https://github.com/saraazzz/Soen-341/issues/13), [US-07, #15](https://github.com/saraazzz/Soen-341/issues/15), and [US-08, #16](https://github.com/saraazzz/Soen-341/issues/16).
- AI resume feedback — [US-10, #18](https://github.com/saraazzz/Soen-341/issues/18).
- Notifications and reminders — [US-12, #27](https://github.com/saraazzz/Soen-341/issues/27).
- Previous decision to carry deployment into Sprint 4 — [Sprint 3, November 13 meeting](../sprint-3/2026-11-13-feature-review.md).

## Next meeting

November 26, 2026, in person after the lab, to review progress against the **at least 50% completion** target for each member. See the [November 26 progress review](2026-11-26-progress-review.md).


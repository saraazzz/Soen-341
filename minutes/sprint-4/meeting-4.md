# Sprint 4 — Meeting 4 — December 2, 2026

**Project** CareerConnect — SOEN 341, Fall 2026  
**Minutes maintained by** Sara Azmoon  
**Record note** I prepared these minutes from our final review and agreed scope decisions. I added repository references while organizing the documentation.

## Meeting details

- **Format** Online, Discord
- **Time** 9:00–9:40 p.m. Eastern Time (40 minutes)
- **Present** Sara, Angelina, Ayza, Tasneem, Ariane (Elfy), Aminata
- **Absent** None

## Purpose

We met to review our completed work, prepare for the final presentation, and make sure our user stories reflected what we were delivering.

## Demonstrations and progress

We each showed our work and confirmed that our assigned work was complete. We prepared for the presentation and reviewed which user stories and requirements should be marked out of scope.

Aminata (Minatta) demonstrated static analysis by installing ESLint and running it on our code. I have not confirmed the exact error and warning counts from the demonstration.

We kept the detailed testing evidence in our release and CI records. Our completion updates referred to the work we were delivering, including the scope decisions below.

## Scope and decisions

We agreed to mark unnecessary or undelivered optional backlog work as out of scope while retaining our implemented core features. I recorded the following details when updating GitHub after our scope agreement:

| Deferred work | Related issues | Retained scope |
| --- | --- | --- |
| Saved jobs/favorites | #17, #51, #52 | Job search, details and applications |
| Community posts | #28, #59, #60 | Existing recruitment workflows |
| Recruiter–candidate messaging | #30, #63, #64 | Application status updates and in-app notifications |
| Search pagination | #46 | Existing keyword/location/type/category filters |
| Email/SMS notification settings and selectable reminder intervals | #57 | In-app notifications and fixed three-day deadline reminders |
| Maximum-three-hashtag rule | #62 | Editable persisted profile skill tags |
| Explicit dashboard response-rate metric | Clarification on #26 and #56 | Application counts/statuses, weekly trends and current charts |

I recorded the fully deferred issues and acceptance tests as **not planned** and placed them under **Out of scope** on our project board. I kept the implemented portions of partially delivered stories in scope and preserved the original issue history.

This records our team’s scope decision. We retained required core features and kept security/validation gaps and unresolved acceptance criteria separate from the optional work we deferred.

## Presentation outline

We agreed on the following outline for our presentation:

| Presenter | What we planned to cover |
| --- | --- |
| Tasneem | Introduce CareerConnect and show our Wiki and repository structure. |
| Sara (me) | I would show our sprint milestones, project board and one decision from our meeting minutes. |
| Angelina | Walk through a user story and its linked tasks, then explain how we validated our AI features. |
| Ayza | Show our branches, contributor activity, a reviewed pull request and the GitHub Actions run. |
| Ariane (Elfy) | Explain one unit test and one acceptance test. |
| Aminata (Minatta) | Share her screen and demonstrate our original AI features on the website. |

## Follow-up actions

| Owner | Action | Target |
| --- | --- | --- |
| All members | Prepare our assigned presentation sections using the outline above and our agreed delivered scope. | Final presentation/demo |
| Sara (me) | Record our meeting minutes and agreed scope decisions in the project documentation and GitHub tracker. | Final documentation |

## Related work

- [December 1 integration review](2026-12-01-integration-review.md).
- [Final scope audit](../../new_code/FINAL_SCOPE_AUDIT.md).
- [Release checklist](../../new_code/RELEASE_CHECKLIST.md).
- [CareerConnect project board](https://github.com/users/saraazzz/projects/2).
- [Sprint 4 milestone](https://github.com/saraazzz/Soen-341/milestone/4).

## Next meeting

This was our final Sprint 4 meeting.


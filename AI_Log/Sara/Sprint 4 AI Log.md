## AI Chat — Sprint 4 Deployment, Testing, and Project Documentation

**Project:** CareerConnect — Job Search and Application Tracking Platform  
**Course:** SOEN 341 — Software Process  
**Responsible Person:** Sara Azmoon  
**AI Tool:** Codex / ChatGPT (OpenAI)  
**Sprint:** Sprint 4  
**Conversation Period:** November–December 3, 2026  
**Chat Link:** https://chatgpt.com/s/cx_6b11993df1748191a4e77357ef6ba5bd

### Purpose of AI Use

I used AI to review the repository and Sprint 4 requirements, organize remaining tasks, finish deployment and integration work, review teammate PRs, test the live website, and prepare project documentation. I requested simple explanations, necessary code comments, and small commits that I would commit, push, and merge manually.

### AI-Suggested and Generated Content

**Deployment and integration:**  
After I specified a free hosting budget and shared a senior student's recommendation, AI helped prepare Vercel, TiDB, and private Cloudflare R2 storage. It assisted with persistent MySQL sessions, database setup, cloud uploads, health checks, and deployment configuration. It also helped fix Vercel startup and frontend-path failures, add owner-protected posting reopening, and improve unavailable-posting feedback. My release work was delivered through PRs #99, #102, #103, and #104.

**Reviews and testing:**  
AI reviewed Angelina's access-control/database PR, identified session-order, resume-privacy, and AI integration problems, and helped check fixes and resolve conflicts. It drafted review comments and commit/PR descriptions. It also reviewed Aminata's CI work and compared test-report claims with available execution evidence.

**Documentation and GitHub organization:**  
AI drafted first-person minutes for November 20, November 26, December 1, and December 2, using the repository's existing format. I supplied attendance, times, progress, handoffs, and presentation roles, and corrected uncertain static-testing claims. AI also helped organize milestones, project cards, assignments, acceptance results, and agreed scope exclusions. At my request, it converted three completed draft cards into issues #113–#115 for database setup, deployment, and hosted verification.

### Validation

I reviewed explanations and outputs while AI checked code, automated tests, hosted APIs, browser behavior, and GitHub records.

- Hosted database setup passed ten schema preflight checks. Release checks verified access restrictions, private resumes, and persistence across redeployment.
- Both hosted AI features returned real provider responses. A job-specific feedback test correctly identified missing content in a fictional minimal resume rather than inventing experience.
- Local reopening/startup-stage validation recorded 196 passing Jest tests on Node 22; 45 Node tests had passed before the startup follow-up. These counts apply to those revisions, not every later change.
- Live checks verified search/filtering, empty results, duplicate prevention, saved statuses, two-application dashboard counts, skill-tag persistence/removal, deadline reminders, and persistent read state.
- Temporary postings were archived and the test account's original skills restored. GitHub updates were verified after saving.

**Validation limits:** These checks did not prove exhaustive AI accuracy or every release scenario. Real-phone acceptance, automatic maintenance execution, and some final configuration/documentation checks remained unconfirmed. No secret values are included in this log.

### Decision

**Modified before use and accepted incrementally after review and testing.**

I selected the hosting approach, completed account/credential steps when needed, supplied meeting details, corrected ownership assumptions, and retained control of commits, pushes, and merges. I separately authorized AI to update GitHub issues and project records.

I corrected overly broad out-of-scope classifications: #46 now covers verified search results with pagination deferred; #55 covers application details/statuses with salary display deferred; and #58 covers reminders/read state with dismissal deferred. Original exclusions remain explicit rather than being claimed as implemented. Team scope decisions were not presented as a verified waiver of course requirements.

### Reflection

AI helped me understand how hosting, databases, sessions, private storage, and integration fit together. Working in small steps helped me review changes and retain control of delivery.

I learned that a successful build does not prove the website works, backend permissions require direct testing, and an incomplete browser action is not necessarily an application bug. I also learned to review AI-generated attribution and completion claims: testing a feature does not make me its original author, and partial implementation should receive credit without hiding deferred requirements.

### Outcome

Deployment and persistent storage were implemented and tested within the recorded scope. Posting reopening and deployment fixes were delivered, teammate changes were reviewed and integrated, and hosted acceptance evidence was recorded. Meeting minutes, release documentation, scope decisions, and GitHub tracking were prepared or updated.

**AI Contribution:** Repository review, coding/debugging, testing, integration assistance, documentation drafts, and authorized GitHub updates.

**Human Contribution:** Requirements and hosting decisions, account setup, teammate coordination, meeting details, review and corrections, manual commits/pushes/merges, and acceptance or modification of AI suggestions.

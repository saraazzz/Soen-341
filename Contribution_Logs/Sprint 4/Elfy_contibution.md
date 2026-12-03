# Sprint 4 Contribution Log: Ariane Madjofo Sofouet

**Project:** CareerConnect  
**GitHub username:** Mesa237  
**Work period:** November 22 to December 3, 2026

---

### Summary of Contributions

- **Shared AI Module:** Moved the Gemini request and resume reading (PDF, DOC, DOCX) out of the feedback route into reusable modules in `server/ai/`, which the job matching route also uses.
- **AI Reliability:** Added a 45-second request timeout, server-side validation of the AI output, and typed errors with tests for each failure case.
- **Privacy and Usage Controls:** Added a per-user rate limit of 10 requests per hour and checked that logs contain no resume text or API key. Documented the privacy information in the README and validation document.
- **Evaluation and Validation:** Built the real-output evaluation with fictional resumes, ran it on the Gemini API, changed the default model to `gemini-flash-lite-latest`, completed the manual review, and wrote the AI feature validation document.
- **Employer UI Redesign:** Redesigned the recruiter dashboard, shared navigation, Post a Job page, and Applicants page, with UI tests, while keeping the existing API behavior.
- **Documentation and CI:** Reviewed the MySQL-backed CI workflow, updated the project wiki against the presentation checklist, fixed the wiki architecture diagram, and prepared for the final presentation.

---

### Detailed Breakdown

| Date | Activity | Contribution and outcome | Supporting evidence |
|---|---|---|---|
| November 22–23, 2026 | **Shared AI Interface and Module** | Agreed the shared AI interface with Ayza, then extracted provider requests and resume reading from the feedback route while keeping PDF, DOC, and DOCX support. | [Commit e5357e4](https://github.com/zayum20/Soen-341/commit/e5357e4), [PR #96](https://github.com/zayum20/Soen-341/pull/96) |
| November 24, 2026 | **Request Timeout and Output Validation** | Added a 45-second timeout with a clear retry message, and server-side checks of required fields, score ranges, arrays, and nested objects. | [Commit e5357e4](https://github.com/zayum20/Soen-341/commit/e5357e4), [PR #96](https://github.com/zayum20/Soen-341/pull/96) |
| November 25, 2026 | **Failure Handling and Privacy Controls** | Added typed errors and tests for timeout, network failure, rate limit, bad key, and malformed or truncated output. Added the per-user rate limit and log checks. | [Commit e5357e4](https://github.com/zayum20/Soen-341/commit/e5357e4), [Commit 4c9f972](https://github.com/zayum20/Soen-341/commit/4c9f972), [PR #97](https://github.com/zayum20/Soen-341/pull/97) |
| November 26–28, 2026 | **Real-Output Evaluation and Validation Document** | Built the evaluation tooling, ran it on the real Gemini API, switched the default model after a failed run, filled in the manual review, and wrote the validation document. | [Commit d645f15](https://github.com/zayum20/Soen-341/commit/d645f15), [PR #105](https://github.com/zayum20/Soen-341/pull/105), [Commit 45564db](https://github.com/zayum20/Soen-341/commit/45564db) |
| November 28, 2026 | **Restored AI Log Entries** | Restored my deleted Sprint 3 AI log entries from main in a new commit, without rewriting history. | [Commit e5213c3](https://github.com/zayum20/Soen-341/commit/e5213c3), [PR #96](https://github.com/zayum20/Soen-341/pull/96) |
| December 1–3, 2026 | **Employer UI Redesign** | Chose the Aurora design direction with the team, then redesigned the dashboard, shared navigation, Post a Job page, and Applicants page. Added UI tests and checked the pages in the browser. | [Commit 1bf8799](https://github.com/zayum20/Soen-341/commit/1bf8799), [PR #109](https://github.com/zayum20/Soen-341/pull/109) |
| December 2, 2026 | **CI Review, Wiki, and Presentation Preparation** | Reviewed the CI workflow, filled the wiki gaps against the presentation checklist, fixed the Mermaid architecture diagram, and prepared for the final presentation. | AI Log Tasks 4.1–4.3, GitHub wiki page history |
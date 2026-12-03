# Sprint 4 Individual Contribution Log — Angelina Yajaira Montano

**Project:** CareerConnect  
**GitHub username:** aymontano1  
**Work period:** November 25–29, 2026  
**Estimated time:** 10h

## Summary

During Sprint 4, I worked on database setup and migrations, resume ownership and privacy, and protected access to resume and candidate information. I consolidated the database configuration, hardened legacy resume handling, and updated the AI feedback and job-matching flows to use private resume files. I also added tests for resume handling and the affected AI routes, and documented the database schema and migration process.

## Detailed Contributions

| Date | Activity | Contribution and outcome | Supporting evidence |
|---|---|---|---|
| November 25–26 | Resume ownership and protected access | Added resume ownership support and protected resume access. Updated candidate profile and resume builder endpoints to enforce access controls, and improved upload handling and safe file replacement. Added database migrations for resume ownership and deadline cleanup, and updated the schema and migration documentation. | [Commit 65e6f4a](https://github.com/zayum20/Soen-341/commit/65e6f4a) |
| November 26 | Private resume handling in AI features | Updated resume retrieval for feedback and job matching so those flows use private application resume files. Added and updated tests for resume handling, feedback, job matching, and server behavior. | [Commit 1c92820](https://github.com/zayum20/Soen-341/commit/1c92820) |
| November 26 | Legacy resume migration safeguards | Hardened the handling of legacy resumes and added regression coverage for the migration behavior. | [Commit 427e355](https://github.com/zayum20/Soen-341/commit/427e355) |
| November 29 | Database configuration and migration setup | Consolidated database configuration into a shared module and clarified the migration setup instructions. | [Commit 472c852](https://github.com/zayum20/Soen-341/commit/472c852) |
| November 29 | Schema and AI usage documentation | Updated the database schema documentation and recorded Sprint 4 AI usage information. | [Commit 74ed3b2](https://github.com/zayum20/Soen-341/commit/74ed3b2) |

## Key Files

- `new_code/server/application-resumes.js`
- `new_code/server/db-config.js` and `new_code/server/db.js`
- `new_code/server/routes/feedback.js` and `new_code/server/routes/job-matching.js`
- `new_code/server/routes/resumes.js` and `new_code/server/server.js`
- `new_code/migrations/006_deprecate_deadline.sql` and `new_code/migrations/007_add_resume_owner.sql`
- `new_code/migrations/README.md` and `new_code/DATABASE_SCHEMA.md`
- Resume, feedback, job-matching, and server tests under `new_code/test/` and `new_code/tests/`

## Summary of Outcomes

The Sprint 4 work added ownership-aware resume handling and protected access paths, connected AI features to private resume storage, improved legacy resume migration behavior, and made database setup and schema documentation clearer. Supporting changes and test updates are recorded in the linked commits.

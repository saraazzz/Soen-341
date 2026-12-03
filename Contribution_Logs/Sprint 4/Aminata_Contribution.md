# Sprint 4 – Individual Contribution Log

**Total Estimated Time Spent: 15 h 30 min**

During Sprint 4, my contributions focused on static analysis, code quality improvement, automated testing, database integration verification, test coverage analysis, continuous integration (CI), Git branch management, and project documentation. I helped introduce ESLint into the CareerConnect project, configure the static-analysis command, and include reported code cleanup changes. I also verified the automated test suites, tested the local MySQL database schema, applied the required database migrations, and validated session persistence. Additionally, I generated and reviewed the Jest coverage report. I merged the latest main branch while preserving the database CI checks, reviewed the final ESLint results, and updated the Sprint 4 testing and static-analysis reports. Finally, I pushed the updated branch and verified that GitHub Actions passed after the pull request.

| # | Contribution | Date | Time Spent | Description | Related Links |
|---|---|---|---|---|---|
| 1 | **ESLint Setup and Static Analysis Configuration** | November 25 – December 3, 2026 | 30 min | Introduced ESLint into the existing CareerConnect project. Added the `eslint.config.mjs` configuration file, configured the `npm run analyze` command, and updated the project's development dependencies and lockfile. Executed the analysis command to verify the setup and identify existing code-quality findings. | [GitHub Repository](https://github.com/saraazzz/Soen-341) |
| 2 | **Code Cleanup and ESLint Findings** | December 2–3, 2026 | 3 hours | Reviewed ESLint findings and included the reported cleanup changes in the Sprint 4 branch. Removed the unused `resumeOptionUpload` variable from `public/apply.js`, the unused `AiError` import from `tests/ai-shared.test.js`, and the unused `posting` variable from `tests/posting-archive.test.js`. Also included related ESLint cleanup changes in the frontend and backend files. | [GitHub Repository](https://github.com/saraazzz/Soen-341) |
| 3 | **Automated Testing, Database Integration, and Coverage Verification** | December 2–3, 2026 | 2 hours | Executed the automated test suite using `npm test`, verifying 38 Jest suites, 229 Jest tests, and 45 Node.js tests with no failures. Ran the database preflight using `npm run check:database`, identified missing schema components, and applied the required migrations to the local MySQL database. Reran the preflight and verified that all 10 database checks passed. Also executed `npm run test:sessions` to verify session persistence across a session-store restart and session invalidation after logout. Generated the Jest coverage report and documented the coverage results and areas needing improvement. | [GitHub Repository](https://github.com/saraazzz/Soen-341) |
| 4 | **Git Branch Management and Main Branch Integration** | December 3, 2026 | 5 hours | Fetched the latest changes from `origin/main` and merged them into `fix/sprint4-analysis-report`. Verified that the merge completed without conflicts and preserved the updated CI workflow, including the MySQL service, migrations, database checks, session tests, and automated tests. | [GitHub Repository](https://github.com/saraazzz/Soen-341) |
| 5 | **Final ESLint Analysis and Result Verification** | December 3, 2026 | 2 hours | Reran ESLint on the merged revision and reviewed the exact output. Recorded 143 errors and 0 warnings at commit `51240d816fb4c66ef749de135cafe70e40713323`. Preserved the earlier pre-merge result of 139 errors separately and documented follow-up actions for shared browser globals, cross-file functions, module boundaries, and unused variables. | [GitHub Repository](https://github.com/saraazzz/Soen-341) |
| 6 | **Sprint 4 Testing and Static Analysis Documentation** | December 3, 2026 | 2 hours | Updated the Sprint 4 testing report, final ESLint report, analysis-fix tracker, and final test results report. Documented the latest commit ID, merge information, ESLint results, automated test results, and outstanding follow-up actions. Committed the four report updates in commit `7951b25`. | [GitHub Repository](https://github.com/saraazzz/Soen-341) |
| 7 | **GitHub Pull Request and CI Verification** | December 3, 2026 | 1 hour | Pushed the updated `fix/sprint4-analysis-report` branch to GitHub and opened a pull request. Reviewed the GitHub Actions results and confirmed that CI completed successfully after the pull request. | [GitHub Actions](https://github.com/saraazzz/Soen-341/actions) |

### Main Git Commits

The following commits are relevant to my Sprint 4 contributions:

- **`ea15c71`** – Add ESLint analysis and Sprint 4 cleanup fixes.
- **`51240d8`** – Merge the latest `origin/main` into the Sprint 4 branch and verify the merged revision.
- **`7951b25`** – Update Sprint 4 testing and ESLint reports.

### Testing Commands

The standardized command used to execute the project's automated tests was:

```bash
npm test
```

This command executes:

- Jest tests: `jest --runInBand --forceExit tests`
- Node.js tests: `node --test ./test/*.test.js`

The database preflight command was:

```bash
npm run check:database
```

The session persistence integration test was executed using:

```bash
npm run test:sessions
```

The Jest coverage report was generated using:

```bash
npx jest --coverage --runInBand --forceExit tests
```

The static-analysis command used was:

```bash
npm run analyze
```

### Automated Test Results

Latest verified local results after merging `origin/main`:

- **Jest test suites:** 38 passed.
- **Jest tests:** 229 passed.
- **Node.js tests:** 45 passed.
- **Total:** 274 tests passed.
- **Failed tests:** 0.

### Database Integration Results

The database integration verification was performed against the local MySQL database, `recruiting_website`.

Initially, the database preflight identified 5 passing checks and 5 failing checks. The missing schema components were addressed by applying the required migrations and setup scripts.

Final verification results:

- **Database preflight:** 10/10 checks passed.
- **Session persistence integration test:** PASS.
- Verified that sessions survive closing and recreating the session store.
- Verified that logging out invalidates the saved session.
- Verified that the temporary database used by the session test was removed after execution.

These results confirm the selected database schema requirements and session persistence behavior locally. The hosted database was not verified.

### Test Coverage Results

Generated a Jest coverage report to measure the extent of automated test coverage.

| Coverage Metric | Result |
|---|---:|
| Statements | 59.60% |
| Branches | 51.27% |
| Functions | 62.32% |
| Lines | 59.86% |

Some modules achieved 100% statement coverage, including:

- `server/ai/errors.js`
- `server/ai/validate-feedback.js`
- `server/db.js`
- `server/deadline-archiver.js`

The report also identified modules that could benefit from additional testing. For example, `server.js` had 41.18% statement coverage, while `notifications.js` had 33.33%.

### Static Analysis Results

The ESLint results were recorded separately to distinguish the earlier pre-merge analysis from the latest merged revision:

- Earlier pre-merge result: 139 errors, 0 warnings.
- Latest merged-revision result: 143 errors, 0 warnings.
- Latest analyzed commit: `51240d816fb4c66ef749de135cafe70e40713323`.

The remaining findings were documented for future follow-up, particularly shared browser globals, cross-file functions, ESLint module boundaries, and unused variables.

### Continuous Integration Results

- Latest `origin/main` changes were merged without conflicts.
- Existing database-related CI checks were preserved.
- The updated branch was pushed to GitHub.
- A pull request was opened.
- **GitHub Actions CI passed after the pull request.**

### Summary

My contributions during Sprint 4 focused on improving the project's static-analysis process, code quality, automated testing, database integration verification, and continuous integration workflow. I introduced ESLint and the `npm run analyze` command, included the reported cleanup changes, and reviewed the remaining static-analysis findings.

I also verified the complete automated test suite after merging the latest main branch. All 274 tests passed locally, consisting of 229 Jest tests and 45 Node.js tests.

For database integration, I identified missing schema components, applied the required migrations, and reran the database preflight. All 10 database checks passed. The session persistence integration test also passed, confirming that sessions survive a session-store restart and are invalidated after logout.

Furthermore, I generated and reviewed the Jest coverage report, which showed 59.60% statement coverage, 51.27% branch coverage, 62.32% function coverage, and 59.86% line coverage. These results provided a baseline for identifying areas where additional tests could improve coverage.

I updated the Sprint 4 testing and static-analysis reports to document the latest verified results, including the 143 ESLint errors, 0 warnings, database test results, coverage metrics, and the exact analyzed commit ID. Finally, I pushed the updated branch and confirmed that GitHub Actions passed after the pull request.

Overall, my Sprint 4 contributions helped strengthen the project's code-quality checks, verify automated testing and local database integration, validate session persistence, preserve the CI workflow, and provide clear documentation of the work completed.

**End Sprint 4 Individual Contribution Log – December 3rd, 2026**



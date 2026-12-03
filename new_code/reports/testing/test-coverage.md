# Test Coverage Report – Sprint 4

## Coverage Execution

Code coverage was measured using Jest's built-in coverage option.

**Command:**

```bash
npx jest --coverage --runInBand --forceExit tests
```

## Overall Coverage Results

| Coverage Metric | Result |
|---|---:|
| Statements | 59.60% |
| Branches | 51.27% |
| Functions | 62.32% |
| Lines | 59.86% |

## Test Execution Results

- **Jest test suites passed:** 38
- **Jest test suites failed:** 0
- **Jest tests passed:** 229
- **Jest tests failed:** 0

## Coverage Observations

Some modules achieved 100% statement coverage, including:

- `server/ai/errors.js`
- `server/ai/validate-feedback.js`
- `server/db.js`
- `server/deadline-archiver.js`

Other modules have room for improvement. For example, `server.js` has 41.18% statement coverage, while `notifications.js` has 33.33%.

These results identify areas where additional tests could improve coverage, particularly for conditional branches and less frequently executed functions.

## Conclusion

The Jest coverage report showed 59.60% statement coverage, 51.27% branch coverage, 62.32% function coverage, and 59.86% line coverage.

All 38 Jest test suites and 229 Jest tests passed successfully.

The coverage report provides a baseline for identifying untested areas and guiding future testing improvements.
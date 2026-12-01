# Real-output evaluation of the AI resume feedback

Purpose: check, with the real Gemini model, that the feedback refers to facts that are
actually in a resume and does not invent skills, employers, numbers or achievements.

Only FICTIONAL resumes are used (`resumes/`). Do not run this on real users' resumes.

## Run it

1. Put `GEMINI_API_KEY` in `new_code/.env` (optionally `GEMINI_MODEL`).
2. From `new_code/`: `node evaluation/run-evaluation.js`
3. Output goes to `evaluation/results/<date-time>/`: one `.json` per case and `results.md`.
4. Open `results.md`, read each case next to the matching `resumes/*.txt`, and fill in the
   "Manual review" lines. Commit the folder as your evidence.

The run sends 5 requests with an 8 second pause between them (free-tier rate limits).
Set `EVAL_DELAY_MS` to change the pause.

## Cases (`cases.json`)

| Case | Resume | What it tests |
|---|---|---|
| 01-strong | strong.pdf | Real numbers may be quoted; Kubernetes, Python and GraphQL are absent and must not be claimed |
| 02-little | little.pdf | No jobs, no SQL or Node.js: encouraging but no invented experience |
| 03-unrelated | unrelated.docx | Restaurant manager (Word file): low match, no software skills invented |
| 04-unclear | unclear.pdf | Almost no information: must say so, no invented name or skills |
| 05-strong-no-posting | strong.pdf | No job posting: matchScore null, no gaps |

The posting (`job-posting.txt`) asks for Kubernetes, Python and GraphQL on purpose, because
none of the resumes has them. That makes invented claims easy to spot.

## Automatic flags (`fact-check.js`)

They are heuristics that point you at suspicious text, not proof.
- error: a skill missing from the resume is listed as a strength, or a requirement for it is marked "met"
- review: a number in the feedback that is not in the resume or posting; a suggested edit that mentions a missing skill
- warn: a score outside the range set in `cases.json` (those ranges are the team's assumptions)

## Mocked tests vs real evaluation

`tests/evaluation-checks.test.js` uses a fake Gemini and runs in CI. It only proves the
tooling works. It says nothing about the quality of real model output: only the manual
review of a real run does.

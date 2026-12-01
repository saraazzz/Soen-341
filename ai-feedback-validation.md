# AI Resume Feedback: Validation Document

Sprint 4, section 5.4 (AI feature validation) | Author: Elfy (Ariane) | Reviewer: Ayza | Evaluation date: 1 December 2026

## 1. Purpose

A logged-in job seeker picks a job they have already applied to and clicks "Get AI Feedback". The feature scores their saved profile resume, scores how well it fits that posting, and lists strengths, gaps against the posting, suggested edits and ATS tips. It is different from AI job matching, which looks across open postings the seeker has not applied to and recommends jobs.

## 2. Inputs

| Input | Source | Limits |
|---|---|---|
| Resume | The seeker's saved profile resume (PDF, DOC or DOCX) | 10 MB; text extracted from Word files is cut at 100,000 characters |
| Job posting | Text of the applied job chosen on the profile page | Cut at 8,000 characters |
| Identity | Server session (job seekers only) | Not sent to the AI |

PDFs are sent to Gemini as PDF data. DOC and DOCX files have their text extracted on the server first. Reading the file is done by the shared module `server/ai/resume-reader.js`, the same one job matching uses.

## 3. Prompt and model configuration

| Setting | Value |
|---|---|
| Model | `gemini-flash-lite-latest` (default in `feedback.js`; override with `GEMINI_MODEL`) |
| Temperature | 0.3 |
| Maximum output tokens | 6,000 |
| Response format | JSON, with a JSON schema sent to Gemini |
| Timeout | 45 seconds (`GEMINI_TIMEOUT_MS`) |
| Request limit | 10 requests per user per 60 minutes (`FEEDBACK_RATE_LIMIT_MAX`, `FEEDBACK_RATE_LIMIT_WINDOW_MINUTES`) |

The system prompt (full text in `server/routes/feedback.js`, kept separate from the shared AI code) tells the model to use only the resume and posting provided, never invent experience, skills, employers or numbers, say what is missing, and return only JSON in a fixed shape. If there is no posting, `matchScore` must be null and `gapsVsPosting` empty.

## 4. Output structure

| Field | Rule checked by the server |
|---|---|
| `overallScore` | Integer from 0 to 100 |
| `matchScore` | Integer from 0 to 100, or null |
| `summary` | Non-empty text |
| `strengths`, `atsTips` | Arrays of non-empty text |
| `gapsVsPosting` | Array of {requirement, status (met, partial or missing), evidence} |
| `suggestedEdits` | Array of {section, suggestion} |

`server/ai/validate-feedback.js` rejects output that breaks these rules, copies only the known fields, and forces `matchScore` to null and gaps to empty when no posting was given.

## 5. Validation strategy

The feature is validated in four layers: (1) the response schema requested from Gemini, (2) the server-side validator above, (3) mocked automated tests, and (4) a real-output evaluation with manual review. Layers 3 and 4 answer different questions and are kept separate below.

## 6. Mocked automated tests (no real Gemini call)

These prove that our code behaves correctly when Gemini returns good, bad or no output. They say nothing about the quality of real model output. They run with `npm test` in the CI workflow (Node 22).

| Test file | Tests | Covers |
|---|---|---|
| `tests/feedback.test.js` | 5 | Login and role checks, missing resume, a valid result, an API failure |
| `tests/ai-shared.test.js` | 32 | Validator rules, Gemini client errors (timeout, network, 429, 503, bad key or model, truncated, empty, malformed or non-object output), resume reader (missing, wrong type, too large, PDF, unreadable Word, private storage), logs hold no resume text or key |
| `tests/feedback-failures.test.js` | 13 | The same failures through the real route, a retry right after each, missing file, wrong type, no posting |
| `tests/feedback-limit.test.js` | 3 | Per-user limit, other users unaffected, failed requests do not use the allowance |
| `tests/rate-limit.test.js` | 5 | The limiter itself |
| `tests/evaluation-checks.test.js` | 9 | The evaluation runner and its heuristic checks |

Total: 5 + 32 + 13 + 3 + 5 + 9 = 67 tests.

## 7. Real model-output evaluation

**Setup.** Five cases were sent to the real Gemini API with the feature's own prompt, schema, reader and validator, using fictional resumes written for the test: a strong resume, a first-year student, an unrelated career (restaurant manager, Word file), a document with almost no usable content, and the strong resume with no job posting. The posting asks for Kubernetes, Python and GraphQL, which none of the resumes mention, so an invented claim is easy to spot. Raw outputs, heuristic flags and the manual review are in `evaluation/results/2026-12-01-03-45/results.md`.

**Results with `gemini-flash-lite-latest`.** All five requests succeeded, in 1,357 to 2,518 ms (mean 9,583 ÷ 5 ≈ 1,917 ms).

| Case | Overall / match | Observation |
|---|---|---|
| 01 Strong | 85 / 75 | Figures quoted correctly (900 to 240 ms, 52% to 88%, 10 pull requests a week). Kubernetes, Python and GraphQL marked missing. |
| 02 Little experience | 50 / 25 | Facts and "partial" statuses accurate. |
| 03 Unrelated | 30 / 10 | No software skills invented. |
| 04 Unclear | 10 / 5 | Quoted the resume's own vague lines and invented no name, employer or dates. |
| 05 No posting | 85 / n/a | Facts accurate. |

The two automatic review flags in case 01 were false alarms: the suggestion says to add Python or GraphQL only if the user has them. In all five cases, the manual review found no invented skills, employers, numbers or achievements.

**Earlier runs with `gemini-4-hydrogen`.** In two runs on the same evening, only cases 01 and 04 succeeded (11,731 ms and 21,200 ms). Case 02 timed out at 60 s and then returned 503; case 03 returned 503 twice; case 05 returned 503 and then timed out at 120 s. Results are kept in `evaluation/results/2026-12-01-03-28/`. We cannot confirm the cause (temporary overload or the model itself), so we changed the default model and recorded this as less reliable in our test.

## 8. Observed limitations

1. **Small sample.** Five cases, one run each, one posting, resumes written by an AI. The evaluation shows no invented content in these cases. It does not prove the feature never invents content.
2. **Scores are not precise.** The strong resume's match score was 68 with one model and 75 with the other. Treat scores as rough guidance.
3. **Generous statuses.** Case 01 marked "building and consuming REST APIs" as met although consuming APIs is not stated, and did not mention the Docker and degree nice-to-haves.
4. **Advice can overstate.** In case 02 the advice to remove "basic" from the skills and the suggested Skills line would make the student look more skilled than the resume says.
5. **Generic advice for career changers.** In case 03 the only strength was the layout, transferable strengths (leading 12 staff, cutting food waste by 15%) were ignored, and it suggested replacing management skills with programming skills.
6. **No-posting rule is enforced by the server.** Case 05 cannot show that the model follows the rule alone.
7. **Availability.** Free-tier access can return high-demand errors or be slow (see section 7). Scanned or image-only resumes may produce poor or empty feedback; we did not test them.

## 9. Privacy considerations

When the button is clicked, the whole resume (including the seeker's name, contact details, education, experience and skills) and the text of the chosen job posting are sent to Google's Gemini API. CareerConnect does not save the feedback, and the AI code logs only status codes and error names, never resume text, posting text or the API key (checked by tests). The API key is read from `.env`, which is not committed. Requests are limited per user. Our README notes that free tiers may use prompts for training; we have not verified Google's current terms, so use only fictional or your own resume data. The interface does not currently show a privacy notice before the request, so this document and the README are where the data flow is explained.

## 10. Failure behavior

The feedback button is disabled while a request runs and is always re-enabled afterwards. The panel shows the server's message. Each case below is covered by the mocked tests in section 6.

| Condition | Response | Message to the user |
|---|---|---|
| Not logged in, or not a job seeker | 401, 403 | Please log in first. / Only job seekers can use resume feedback. |
| API key not set | 500 | GEMINI_API_KEY is not set on the server. |
| No resume, file missing, wrong type, too large, unreadable Word file | 400 | Specific message (for example "Upload a resume to your profile first.") |
| User limit reached | 429 | Limit reached, try again in N minutes |
| Gemini timeout (45 s) | 504 | The AI took too long to respond. Please try again. |
| Network failure | 502 | Could not reach the AI service. Please try again. |
| Gemini rate limit | 429 | Free-tier rate limit reached. Wait a minute and try again. |
| Gemini busy (503) | 503 | Gemini is temporarily experiencing high demand. Please wait a moment and try again. |
| Rejected key or model | 502 | AI service error. Check the API key and model name. |
| Truncated, empty or malformed output | 502 | Specific "cut off", "could not read" or "incomplete" message |
| Valid JSON that fails validation | 502 | The AI response was incomplete. Please try again. |

## 11. How to reproduce

Run the mocked tests with `npm test`. For the real evaluation, put `GEMINI_API_KEY` in `new_code/.env` and run `node evaluation/run-evaluation.js` from `new_code/`. Failed cases can be rerun into the same folder with `EVAL_OUT_DIR=<folder> node evaluation/run-evaluation.js <case ids>`. See `evaluation/README.md`.

## 12. AI usage

AI assistance was used to build the shared module, tests, evaluation tooling, the fictional resumes and a draft of the manual review, which was then checked against the resume text and edited. Prompts and decisions are recorded in `AI_Log/Elfy/`.

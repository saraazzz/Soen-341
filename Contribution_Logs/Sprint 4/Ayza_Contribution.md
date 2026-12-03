# Ayza Waris — Sprint 4 Individual Contribution Log

**Project:** CareerConnect — Job Search and Application Tracking Platform
**Course:** SOEN 341 — Software Process
**GitHub Username:** `zayum20`
**Total Estimated Time Spent:** 12.5h

## Contribution Overview

During Sprint 4, my assigned work was the second generative-AI feature: job matching from a seeker's skills, experience, education, preferences, and resume. The feature recommends real open postings the seeker has not applied to. It is separate from resume feedback, which reviews one resume against one job the seeker already applied to.

I used Cursor to build the feature, rejected a version that scored jobs locally without Gemini, and kept the recommendation reasons, evidence, and gaps coming from the model. I demonstrated it on November 26 and explained how teammates add their own Gemini API key locally. The key stayed in `.env` and was not committed.

I also let a profile save without a phone number and refreshed styling on the profile, applications, and job-matches pages.

## Detailed Contribution Log

| # | Contribution | Date | Time Spent | Description | Related Evidence |
| 1 | Job matching service | November 23–24 | 4h | Loaded the logged-in seeker's profile, skills, preferences, and resume, then sent at most 12 open jobs to Gemini. Skipped archived jobs, expired jobs, and jobs the seeker already applied to. Dropped invented ids, duplicates, and malformed items, then checked that the chosen jobs were still open. Titles and companies come from the database. | [Commit `e8eef1e`](https://github.com/zayum20/Soen-341/commit/e8eef1e), `new_code/server/job-matching.js`, `new_code/server/routes/job-matching.js` |
| 2 | Job Matches page | November 24 | 2h | Added the job-matches page, the Job Matches menu link, and the link from the Jobs page. Each card shows the reason, evidence, and gaps, and View job opens the existing job page. A partial match stays on the card, with missing skills listed as gaps. | `new_code/public/job-matches.html`, `new_code/public/job-matches.js`, `new_code/public/job-matches.css`, `new_code/public/nav-bar.js` |
| 3 | Story, migration, tests, and setup notes | November 24 | 2h | Added user story US-16, migration `005_job_seeker_match_profile.sql`, `GEMINI_API_KEY` in `.env.example`, `README-ai-job-matching.md`, and automated tests for authentication, isolation, empty states, and invalid model output. | `User Stories`, `new_code/README-ai-job-matching.md`, `new_code/tests/job-matching.test.js` |
| 4 | Gemini setup and team demonstration | November 24–26 | 2h | Changed the model to `gemini-flash-lite-latest` after `gemini-4-hydrogen` returned a temporary unavailable error. Signed in as the local demo seeker and confirmed a Frontend Intern card with a reason, evidence, a JavaScript gap, and a working job link. At the November 26 meeting I showed the feature and explained how each teammate adds the API key to their own local environment. | [November 26 minutes](minutes/sprint-4/meeting-2.md), `AI_Log/Ayza/.gitkeep` Entry 4 |
| 5 | Profile save and page refresh | November 26 | 1.5h | Allowed a profile to save when the phone number is blank, and saved address and postal code the same way. Refreshed styling on the profile, applications, navigation, and job-matches pages, including the wave background. | [Commit `dd78158`](https://github.com/zayum20/Soen-341/commit/dd78158) |
| 6 | AI usage record | November 26 | 1h | Wrote the Sprint 4 AI log for job matching, including the prompts I kept, the local-scoring version I rejected, the model change, and the browser check. | [Commit `b937d26`](https://github.com/zayum20/Soen-341/commit/b937d26), [Commit `7112eba`](https://github.com/zayum20/Soen-341/commit/7112eba), `AI_Log/Ayza/.gitkeep` |

**Total Time:** 12.5h

## Implementation Evidence

- **[Commit `e8eef1e` — Add AI job matching recommendations for open postings](https://github.com/zayum20/Soen-341/commit/e8eef1e):** 16 files, 1,798 insertions, including the matching service, the job-matches page, US-16, migration 005, and tests.
- **[Commit `dd78158` — Refresh the site look and let a profile save without a phone number](https://github.com/zayum20/Soen-341/commit/dd78158).**
- **Assignment:** [November 20 planning meeting](minutes/sprint-4/meeting-1.md).
- **Demonstration:** [November 26 progress review](minutes/sprint-4/meeting-2.md).
- **AI use record:** `AI_Log/Ayza/.gitkeep`, Entry 4.

## Challenges and Resolutions

**Model output had to stay grounded:** A first version scored jobs locally without Gemini. I rejected it because the assignment requires the model to write the reasons. The server now asks Gemini for job ids, reasons, evidence, and gaps, then drops anything that is not a real open job from the candidate list.

**Gemini availability:** `gemini-4-hydrogen` returned a temporary unavailable error. The feature uses `gemini-flash-lite-latest`.

**API key:** The key stays in each person's local `.env`. It was not committed, and I showed the team where to put it.

**Local data:** The local demo database had one open posting, so the page showed that Frontend Intern card. Another recommendation appears only after another open posting exists.

## Summary

My Sprint 4 work added AI job matching for open postings the seeker has not applied to, with reasons, evidence, and gaps written by Gemini and checked against the database. I demonstrated it on November 26, documented the setup, and also made phone, address, and postal code optional on profile save.

Cursor assisted with the implementation. I set the requirements, rejected the local-scoring version, checked the result in the browser, and committed `e8eef1e` without the API key.

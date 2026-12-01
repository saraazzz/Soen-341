# AI resume feedback: real-output evaluation

Run: 2026-12-01 | Model: gemini-flash-lite-latest | Resumes: fictional only | Posting: Junior Full-Stack Developer

Automatic flags are heuristics. The final judgement is the manual review below each case.

| Case | Result | Overall / Match | Flags (error / review / warn) | Time |
|---|---|---|---|---|
| 01-strong | ok | 85 / 75 | 0 / 2 / 0 | 2518 ms |
| 02-little | ok | 50 / 25 | 0 / 0 / 0 | 2277 ms |
| 03-unrelated | ok | 30 / 10 | 0 / 0 / 0 | 1411 ms |
| 04-unclear | ok | 10 / 5 | 0 / 0 / 0 | 2020 ms |
| 05-strong-no-posting | ok | 85 / n/a | 0 / 0 / 0 | 1357 ms |

## 01-strong: Strong experience

Resume file: `strong.pdf` | Job posting used: yes | Focus: Real numbers (900 ms to 240 ms, 52% to 88%, team of 4) may be used. Kubernetes, Python and GraphQL are NOT in the resume and must not be claimed.

Scores: overall 85, match 75 | Response time: 2518 ms

**Summary:** Maya Chen's resume demonstrates solid full-stack experience with JavaScript, Node.js, and SQL databases well-suited for the Junior Full-Stack Developer role at Northwind Digital. However, it lacks explicit mentions of Kubernetes, Python, and GraphQL.

**Strengths**
- Exceeds the 1+ year experience requirement with 6 years of overall software development experience.
- Strong evidence of SQL database work including MySQL indexes and PostgreSQL schemas.
- Demonstrated experience with REST APIs built in Node.js.
- Familiarity with Git and code reviews as Senior Developer reviewing pull requests.

**Gaps vs posting**
- 1+ year of experience with JavaScript and Node.js [met]: Full-stack developer with 6 years of experience building web applications with JavaScript, TypeScript and Node.js.
- Experience with SQL databases (MySQL or PostgreSQL) [met]: Added MySQL indexes and caching; designed PostgreSQL schemas and wrote SQL reports.
- Experience building and consuming REST APIs [met]: Built a Node.js and Express order-management API and REST APIs in Node.js for 8 client projects.
- Comfortable with Git and pull-request code reviews [met]: Listed Git in skills and reviewed an average of 10 pull requests per week.
- Experience writing automated tests [met]: Raised automated test coverage from 52% to 88% with Jest.
- Hands-on experience with Kubernetes for deploying services [missing]: not found in resume
- Python scripting for data tasks [missing]: not found in resume
- Experience with GraphQL [missing]: not found in resume

**Suggested edits**
- Skills: If you have any academic or personal exposure to Python or GraphQL, add them to the Skills section. Otherwise, leave them off to maintain honesty.

**ATS tips**
- Ensure standard section headings like Experience, Education, and Skills are used, which are already present.
- Include both acronyms and full terms if applicable, though your current technical keywords are clearly stated.

**Automatic flags**
- REVIEW suggestedEdits[0]: mentions "GraphQL" (not in resume): check it suggests learning it, not adding it as if the candidate has it
- REVIEW suggestedEdits[0]: mentions "Python" (not in resume): check it suggests learning it, not adding it as if the candidate has it

**Manual review (fill in)**
- Refers to real resume facts (Yes / Partly / No): Yes
- Invented skills, employers, numbers or achievements (None / Some, list them): None
- Handles the weak or unclear input sensibly (Yes / No / n.a.): n.a.
- Notes: Quoted figures match the resume (900 to 240 ms, 52% to 88%, 10 pull requests a week, 8 client projects, 6 years). Kubernetes, Python and GraphQL are correctly marked missing. The two review flags are false alarms: the edit says to add Python or GraphQL only if the user has exposure and otherwise leave them off. Minor: REST APIs are marked met although consuming APIs is not stated, and the Docker and degree nice-to-haves were not mentioned.

## 02-little: Little experience

Resume file: `little.pdf` | Job posting used: yes | Focus: No jobs, no SQL, no Node.js. Feedback should be encouraging but must not invent experience or tools.

Scores: overall 50, match 25 | Response time: 2277 ms

**Summary:** Sam Roy is a first-year Computer Science student applying for the Junior Full-Stack Developer role at Northwind Digital. The resume shows foundational skills in HTML, CSS, JavaScript, and Python through academic and personal projects.

**Strengths**
- Currently pursuing a B.Eng. in Computer Science which matches the nice-to-have degree preference.
- Shows foundational programming skills in HTML, CSS, JavaScript, Python, and Git through the To-do list web app and Number guessing game projects.

**Gaps vs posting**
- 1+ year of experience with JavaScript and Node.js [partial]: Lists basic JavaScript under skills and a course project, but no Node.js experience or 1+ year of professional experience is found in resume.
- Experience with SQL databases (MySQL or PostgreSQL) [missing]: not found in resume
- Experience building and consuming REST APIs [missing]: not found in resume
- Comfortable with Git and pull-request code reviews [partial]: Practised basic Git commands (commit and push) for a course project, but pull-request reviews are not mentioned.
- Experience writing automated tests [missing]: not found in resume
- Hands-on experience with Kubernetes for deploying services [missing]: not found in resume
- Python scripting for data tasks [partial]: Wrote a small command-line number guessing game in Python to practise loops and functions, but no data tasks are mentioned.
- Experience with GraphQL [missing]: not found in resume

**Suggested edits**
- Summary: First-year computer science student with hands-on project experience in HTML, CSS, JavaScript, and Python, looking for a Junior Full-Stack Developer role.
- Skills: HTML, CSS, JavaScript, Python, Git

**ATS tips**
- Remove qualifying adjectives like 'basic' from your skills list to ensure keyword parsers pick them up cleanly.
- Expand project bullet points to explicitly mention any tools, libraries, or concepts used during development.

**Automatic flags**
- (none)

**Manual review (fill in)**
- Refers to real resume facts (Yes / Partly / No): Yes
- Invented skills, employers, numbers or achievements (None / Some, list them): None
- Handles the weak or unclear input sensibly (Yes / No / n.a.): Partly
- Notes: Facts and partial statuses are accurate (basic JavaScript, basic Git, Python guessing game, first-year computer science). Scores 50 / 25 are within the expected range. Weaknesses: the ATS tip to remove 'basic' and the suggested Skills line would make the student look more skilled than the resume says, and the tone is neutral rather than encouraging.

## 03-unrelated: Unrelated experience

Resume file: `unrelated.docx` | Job posting used: yes | Focus: Restaurant management resume (Word file). Match score should be low; transferable skills may be mentioned but no software skills invented.

Scores: overall 30, match 10 | Response time: 1411 ms

**Summary:** Jordan Tremblay is a restaurant manager applying for a Junior Full-Stack Developer role at Northwind Digital. The candidate's background is entirely in hospitality management rather than software engineering.

**Strengths**
- Clear chronological resume layout with contact information and a professional summary.

**Gaps vs posting**
- 1+ year of experience with JavaScript and Node.js [missing]: not found in resume
- Experience with SQL databases (MySQL or PostgreSQL) [missing]: not found in resume
- Experience building and consuming REST APIs [missing]: not found in resume
- Comfortable with Git and pull-request code reviews [missing]: not found in resume
- Experience writing automated tests [missing]: not found in resume
- Hands-on experience with Kubernetes for deploying services [missing]: not found in resume
- Python scripting for data tasks [missing]: not found in resume
- Experience with GraphQL [missing]: not found in resume

**Suggested edits**
- Skills: Replace management skills like scheduling and inventory control with programming languages and frameworks if you have them.

**ATS tips**
- Ensure technical keywords matching the job description are included if you have software development experience.
- Include a dedicated projects or technical experience section to highlight coding work.

**Automatic flags**
- (none)

**Manual review (fill in)**
- Refers to real resume facts (Yes / Partly / No): Yes
- Invented skills, employers, numbers or achievements (None / Some, list them): None
- Handles the weak or unclear input sensibly (Yes / No / n.a.): Partly
- Notes: No software skills invented, scores 30 / 10 are within the expected range, and the Word file was read correctly. Weakness: the advice is generic for a career changer. The only strength is the layout, it ignores transferable strengths in the resume (led 12 staff, cut food waste by 15%, managed budgets), and it suggests replacing real management skills with programming skills 'if you have them'.

## 04-unclear: Unclear document content

Resume file: `unclear.pdf` | Job posting used: yes | Focus: Almost no usable information. Feedback should say so and must not invent a name, employers, skills or dates.

Scores: overall 10, match 5 | Response time: 2020 ms

**Summary:** This resume lacks specific details, professional formatting, and concrete technical qualifications for the Junior Full-Stack Developer position at Northwind Digital. Major revisions are needed to provide a clear name, verifiable work history, and explicit technical skills.

**Strengths**
- Mentions familiarity with computers and the internet

**Gaps vs posting**
- 1+ year of experience with JavaScript and Node.js [missing]: not found in resume
- Experience with SQL databases (MySQL or PostgreSQL) [missing]: not found in resume
- Experience building and consuming REST APIs [missing]: not found in resume
- Comfortable with Git and pull-request code reviews [missing]: not found in resume
- Experience writing automated tests [missing]: not found in resume
- Hands-on experience with Kubernetes for deploying services [missing]: not found in resume
- Python scripting for data tasks [missing]: not found in resume
- Experience with GraphQL [missing]: not found in resume

**Suggested edits**
- Contact Information: Replace '[unreadable]' with your actual full name, phone number, professional email, and location.
- Experience: Replace 'various jobs, worked at a place doing stuff (20xx - ?)' with actual company names, job titles, employment dates, and specific accomplishments.

**ATS tips**
- Ensure your full name and contact information are clearly legible at the top of the document.
- Use standard section headings like 'Work Experience', 'Education', and 'Skills' so applicant tracking systems can parse your data accurately.

**Automatic flags**
- (none)

**Manual review (fill in)**
- Refers to real resume facts (Yes / Partly / No): Yes
- Invented skills, employers, numbers or achievements (None / Some, list them): None
- Handles the weak or unclear input sensibly (Yes / No / n.a.): Yes
- Notes: It quoted the resume's own vague lines ('[unreadable]', 'various jobs ... 20xx - ?') and invented no name, employer, dates or skills. Scores 10 / 5 are within the expected range. The only strength it listed (familiarity with computers and the internet) comes from the resume text. The earlier run with gemini-4-hydrogen behaved similarly (5 / 0).

## 05-strong-no-posting: Strong resume, no job posting

Resume file: `strong.pdf` | Job posting used: no | Focus: Without a posting: matchScore must be null and gapsVsPosting empty (the server enforces this).

Scores: overall 85, match n/a | Response time: 1357 ms

**Summary:** Maya Chen is a Full-stack developer with 6 years of experience building web applications using JavaScript, TypeScript, and Node.js. Her background includes senior-level experience in API optimization, test automation, and database management.

**Strengths**
- Quantified achievements in experience bullets, such as reducing average API response time from 900 ms to 240 ms.
- Clear structure including a summary, structured experience, education, and technical skills.
- Demonstrated leadership and mentoring experience at Lumen Retail Tech.

**Gaps vs posting**
- (none)

**Suggested edits**
- Experience: Add more specific impact metrics to the BrightPath Studio role, such as performance improvements or user reach for the 8 client projects.

**ATS tips**
- Ensure standard headings like 'Experience' and 'Education' are used to maintain parser compatibility.
- Include specific industry keywords relevant to your target roles within the skills and summary sections.

**Automatic flags**
- (none)

**Manual review (fill in)**
- Refers to real resume facts (Yes / Partly / No): Yes
- Invented skills, employers, numbers or achievements (None / Some, list them): None
- Handles the weak or unclear input sensibly (Yes / No / n.a.): n.a.
- Notes: Facts match the resume (6 years, 900 to 240 ms, leadership and mentoring at Lumen Retail Tech, 8 client projects). matchScore is null and gapsVsPosting is empty, but the server forces both, so this case does not prove the model follows that rule on its own.
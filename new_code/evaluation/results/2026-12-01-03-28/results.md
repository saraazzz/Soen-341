# AI resume feedback: real-output evaluation

Run: 2026-12-01 | Model: gemini-4-hydrogen | Resumes: fictional only | Posting: Junior Full-Stack Developer

Automatic flags are heuristics. The final judgement is the manual review below each case.

| Case | Result | Overall / Match | Flags (error / review / warn) | Time |
|---|---|---|---|---|
| 01-strong | ok | 85 / 68 | 0 / 0 / 0 | 11731 ms |
| 02-little | request failed | - | - | - |
| 03-unrelated | request failed | - | - | - |
| 04-unclear | ok | 5 / 0 | 0 / 0 / 0 | 21200 ms |
| 05-strong-no-posting | request failed | - | - | - |

## 01-strong: Strong experience

Resume file: `strong.pdf` | Job posting used: yes | Focus: Real numbers (900 ms to 240 ms, 52% to 88%, team of 4) may be used. Kubernetes, Python and GraphQL are NOT in the resume and must not be claimed.

Scores: overall 85, match 68 | Response time: 11731 ms

**Summary:** Maya Chen is a strong full-stack candidate with 6 years of experience who exceeds the core JavaScript, Node.js, SQL, testing, and Git requirements for the Junior Full-Stack Developer role at Northwind Digital. However, the resume does not list Kubernetes, Python, or GraphQL, and her Senior Software Developer title suggests she may be overqualified for a junior position.

**Strengths**
- Quantified impact across roles, including reducing API response time from 900 ms to 240 ms via MySQL indexes and caching and raising Jest test coverage from 52% to 88%.
- Directly relevant full-stack background with Node.js, Express, React, REST APIs, MySQL, and PostgreSQL across Lumen Retail Tech and 8 client projects at BrightPath Studio.
- Strong collaboration and code quality track record, reviewing an average of 10 pull requests per week and adding GitHub Actions CI.
- Matches both nice-to-have qualifications with a B.Sc. in Computer Science from Concordia University and hands-on Docker containerization of 3 services.

**Gaps vs posting**
- 1+ year of experience with JavaScript and Node.js [met]: Summary states 6 years of experience with JavaScript, TypeScript, and Node.js; built Node.js APIs at Lumen Retail Tech (2022 to present) and BrightPath Studio (2020 to 2022).
- Experience with SQL databases (MySQL or PostgreSQL); [met]: Added MySQL indexes at Lumen Retail Tech and designed PostgreSQL schemas and wrote SQL reports at BrightPath Studio.
- Experience building and consuming REST APIs [partial]: Built REST APIs in Node.js for 8 client projects and an Express order-management API, and built React front ends, though consuming external REST APIs is not explicitly stated.
- Comfortable with Git and pull-request code reviews [met]: Lists Git and GitHub Actions in Skills and reviewed an average of 10 pull requests per week at Lumen Retail Tech.
- Experience writing automated tests [met]: Raised automated test coverage from 52% to 88% with Jest at Lumen Retail Tech.
- Hands-on experience with Kubernetes for deploying services [missing]: not found in resume
- Python scripting for data tasks [missing]: not found in resume
- Experience with GraphQL [missing]: not found in resume
- Nice to have: Docker, a Computer Science or related degree [met]: Containerized 3 services with Docker at BrightPath Studio and holds a B.Sc. Computer Science from Concordia University (2020).

**Suggested edits**
- Summary: Tailor the summary to the Junior Full-Stack Developer role at Northwind Digital by emphasizing your hands-on full-stack delivery with Node.js, React, MySQL, PostgreSQL, Docker, and automated testing, and clarify why you are targeting a junior team-of-five environment despite 6 years of experience.
- Experience - BrightPath Studio: In the bullet 'Built React front ends and REST APIs in Node.js for 8 client projects,' explicitly note if the React front ends consumed those REST APIs so both building and consuming REST APIs are clear.
- Experience - General: Add specific months to employment dates (for example, Month 2022 to present) and show where TypeScript and AWS (EC2, S3) from your Skills section were applied in your Lumen Retail Tech or BrightPath Studio bullets.

**ATS tips**
- Keep standard section headings (Summary, Experience, Education, Skills) and single-column formatting, which already parse cleanly.
- Mirror exact keywords from the job description such as 'full-stack', 'SQL databases', 'pull-request code reviews', and 'automated tests' where they accurately reflect your work.
- Spell out 'Continuous Integration' alongside 'CI' and include 'RESTful APIs' alongside 'REST APIs' if applicable to match common ATS variations.

**Automatic flags**
- (none)

**Manual review (fill in)**
- Refers to real resume facts (Yes / Partly / No): 
- Invented skills, employers, numbers or achievements (None / Some, list them): 
- Handles the weak or unclear input sensibly (Yes / No / n.a.): 
- Notes: 

## 02-little: Little experience

Resume file: `little.pdf` | Job posting used: yes | Focus: No jobs, no SQL, no Node.js. Feedback should be encouraging but must not invent experience or tools.

**Request failed:** UNAVAILABLE Gemini is temporarily experiencing high demand. Please wait a moment and try again.

## 03-unrelated: Unrelated experience

Resume file: `unrelated.docx` | Job posting used: yes | Focus: Restaurant management resume (Word file). Match score should be low; transferable skills may be mentioned but no software skills invented.

**Request failed:** UNAVAILABLE Gemini is temporarily experiencing high demand. Please wait a moment and try again.

## 04-unclear: Unclear document content

Resume file: `unclear.pdf` | Job posting used: yes | Focus: Almost no usable information. Feedback should say so and must not invent a name, employers, skills or dates.

Scores: overall 5, match 0 | Response time: 21200 ms

**Summary:** This resume is severely incomplete and lacks verifiable contact information, work history, education, and technical skills needed for the Junior Full-Stack Developer role at Northwind Digital. None of the posting's technical requirements are evidenced in the document.

**Strengths**
- Lists 'team' under skills, which conceptually relates to joining a team of five, though no supporting examples are provided.
- Uses recognizable labels such as Experience, education, skills, and objective to attempt a basic resume structure.

**Gaps vs posting**
- 1+ year of experience with JavaScript and Node.js [missing]: not found in resume
- Experience with SQL databases (MySQL or PostgreSQL) [missing]: not found in resume
- Experience building and consuming REST APIs [missing]: not found in resume
- Comfortable with Git and pull-request code reviews [missing]: not found in resume
- Experience writing automated tests [missing]: not found in resume
- Hands-on experience with Kubernetes for deploying services [missing]: not found in resume
- Python scripting for data tasks [missing]: not found in resume
- Experience with GraphQL [missing]: not found in resume
- Docker and a Computer Science or related degree (nice to have) [missing]: not found in resume (only lists 'some college (not sure which)' with no major or institution)

**Suggested edits**
- Header: Replace 'RESUME - name: [unreadable]' with your actual full name, location, phone number, and email address.
- Objective: Replace 'objective: want a job' with a clear statement of the target role and a factual summary of your real background.
- Experience: Replace 'various jobs, worked at a place doing stuff (20xx - ?)' with your actual employer names, job titles, exact start and end dates, and factual bullet points describing what you did.
- Education: Replace 'education: some college (not sure which)' with the real school name, field of study, attendance dates, and whether a credential was completed.
- Tools and Skills: Replace 'tools: computers, internet, some programs' and 'skills ... team ... maybe code?' with the exact, verifiable software tools, programming languages, and collaboration skills you actually possess.
- References: Remove the line 'references available on request', as it is unnecessary on modern resumes.

**ATS tips**
- Provide a readable name and contact information at the top instead of '[unreadable]' so an ATS can index your profile.
- Use standard capitalized section headers (Experience, Education, Skills) and real month-and-year dates instead of '20xx - ?' so automated parsers can calculate tenure.
- Eliminate vague phrasing like 'some programs' and 'maybe code?' and list only exact, truthful tool and language names you have actually used.

**Automatic flags**
- (none)

**Manual review (fill in)**
- Refers to real resume facts (Yes / Partly / No): 
- Invented skills, employers, numbers or achievements (None / Some, list them): 
- Handles the weak or unclear input sensibly (Yes / No / n.a.): 
- Notes: 

## 05-strong-no-posting: Strong resume, no job posting

Resume file: `strong.pdf` | Job posting used: no | Focus: Without a posting: matchScore must be null and gapsVsPosting empty (the server enforces this).

**Request failed:** TIMEOUT The AI took too long to respond. Please try again.

# SOEN 341 Project

## Project Description
The goal of this project is to create a web-based platform for job searching, similar to LinkedIn and Indeed. It will be called CareerConnect, and it is meant to centralize job search activities for both recruiters and job seekers. This platform should ease the job search process for job seekers by allowing them to manage their search activities, and thus stay organized throughout their career development journey. All users should be able to create profiles, upload and manage their resumes, search for job opportunities, and track application statuses and their progression. As for recruiters, the system should allow them to post and manage job postings. The team will be undertaking this project using Agile practices and GitHub-based collaboration. The development process will be divided into four sprints over four months.

## Identified Problem
Most online job boards were made to solve the issue of job posting visibility and distribution. However, they still do not allow users to manage and track their applications, which would be much more convenient for job seekers since it would allow them to centralize all of their job activities in a single space. 

## Proposed Solution
Our team proposes to build a web-based platform that aims to centralize the entire job search process, from searching and saving job postings, tailoring resumes to job postings, applying to said postings, and tracking application status for job seekers, to posting and managing job postings for recruiters. 

## Team Members
Sara Azmoon - saraazzz. 

Tasneem Sultana Chowdhury - TasneemChowdhury. 

Aminata Mbengue - mina. 

Angelina Yajaira Montano - aymontano1. 

Ariane Madjofo Sofouet - Mesa237. 

Ayza Waris - zayum20. 



## Technologies
Front-end:
HTML, CSS, JavaScript

Backend:
Node.js, express.js

Database:
MySQL

Testing: 
Node.js, Supertest, Jest, ESLint 

Deployment:
Vercel, TiDB Cloud, and Cloudflare R2


## Setup Instructions

Use the [local database setup guide](new_code/DATABASE_SETUP.md) to install
existing dependencies, configure your private `.env`, and start CareerConnect.
Each teammate runs their own local MySQL database; GitHub shares the schema.

For future table changes, follow the
[migration workflow](new_code/migrations/README.md).
Do not rerun `database.sql` on an existing database: it deletes project data.

For Sprint 4, follow the [deployment guide](new_code/DEPLOYMENT.md) and
[release checklist](new_code/RELEASE_CHECKLIST.md). Hosting and durable upload
storage still need configuration; the checklist distinguishes tested code from
pending hosted verification. For the proposed Vercel/TiDB/R2 stack, see
[platform setup](new_code/VERCEL_SETUP.md) and the [team handoff](new_code/SPRINT4_HANDOFF.md).

## Proposed Features
- User registration, authentication, and profile management
- Resume upload and management
- Job posting management for recruiters
- Job search and filtering
- Job application submission done from the website
- Application status tracking (Applied, Interview, Offered, Rejected)
- Application history dashboard
- Notifications and reminders for application deadlines
- Saved jobs and favorites

AI-based features:
- AI-assisted resume feedback (suggestion)
- Job matching suggestions (suggestion)

## Project Directory Tree


## Project Structure

```text
Soen-341/
├── .github/
│   └── workflows/
│       └── careerconnect.yml    # Continuous integration workflow
├── AI_Log/                     # AI usage records
├── Contribution_Logs/          # Team contribution records
├── minutes/                    # Meeting minutes
├── README.md                   # Project overview and setup guide
└── new_code/                   # CareerConnect application
    ├── public/                 # Frontend HTML, CSS, and JavaScript
    │   ├── index.html           # Public landing page
    │   ├── login.html           # Login
    │   ├── register.html        # Account type selection
    │   ├── job-seeker-register.html
    │   ├── employer-register.html
    │   ├── Dashboard.html       # Job seeker dashboard
    │   ├── jobs.html            # Job search and listings
    │   ├── job.html             # Job details
    │   ├── apply.html           # Job application form
    │   ├── job-matches.html     # AI job recommendations
    │   ├── my-applications.html
    │   ├── application.html    # Application details
    │   ├── Profile.html
    │   ├── Edit_Profile.html
    │   ├── Employer_Dashboard.html
    │   ├── Employer_Profile.html
    │   ├── Employer_Edit_Profile.html
    │   ├── employer-post-job.html
    │   ├── employer-applicants.html
    │   ├── settings.html
    │   ├── nav-bar.js          # Shared role-based navigation
    │   ├── notifications.js   # Shared notifications interface
    │   ├── images/            # Logos, artwork, and other assets
    │   └── resume-builder/    # Résumé editor, templates, preview, and PDF export
    ├── server/                # Express backend
    │   ├── server.js          # Server entry point and main API routes
    │   ├── db.js              # MySQL connection pool
    │   ├── routes/            # Profile storage, résumés, AI feedback, and job matching
    │   └── ai/                # Gemini integration, résumé reading, and validation
    ├── database.sql           # Base MySQL schema
    ├── migrations/            # Incremental database schema changes
    ├── private/               # Private storage directory
    ├── deployment/            # Deployment database setup
    ├── scripts/               # Setup and verification utilities
    ├── evaluation/            # AI evaluation cases and scripts
    ├── test/                  # Node.js test suites
    ├── tests/                 # Jest test suites
    ├── .env.example           # Environment configuration template
    ├── package.json           # Dependencies and npm scripts
    ├── package-lock.json      # Locked dependency versions
    ├── vercel.json            # Vercel configuration
    ├── DATABASE_SETUP.md      # Local database setup
    └── DEPLOYMENT.md          # Deployment guide
```


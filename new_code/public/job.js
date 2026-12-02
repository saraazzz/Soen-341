const jobDetail = document.getElementById("job-detail");
const jobActions = document.getElementById("job-actions");
const applyJobLink = document.getElementById("apply-job-link");
const alreadyAppliedButton = document.getElementById("job-already-applied");
const jobFeedbackBtn = document.getElementById("job-feedback-btn");
const jobFeedbackPanel = document.getElementById("job-feedback-panel");
const confirmation = document.getElementById("confirmation");
const pageMessage = document.getElementById("page-message");
const params = new URLSearchParams(window.location.search);
const jobId = Number(params.get("id"));
let currentJob = null;

function showPageMessage(message) {
    pageMessage.hidden = false;
    pageMessage.textContent = message;
}

function showConfirmation(status) {
    const badge = document.createElement("span");
    badge.className = "status-badge";
    if (APPLICATION_STATUSES.includes(status)) badge.classList.add(statusClass(status));
    badge.textContent = status || "Status unavailable";
    document.getElementById("job-application-status").replaceChildren(badge);
    confirmation.dataset.status = status || "";
    confirmation.hidden = false;
    alreadyAppliedButton.hidden = false;
    jobActions.hidden = false;
}

function renderJob(job) {
    document.title = `${job.title} | CareerConnect`;
    const company = job.company_name || "Company";
    const location = job.location || "Location not listed";
    const type = job.job_type || "Job type not listed";
    const posted = formatDate(job.created_at);
    const fields = {
        "job-title": job.title,
        "job-company": company,
        "job-location": location,
        "job-type": type,
        "job-banner-company": company,
        "job-banner-location": location,
        "job-banner-type": type,
        "job-company-initial": Array.from(company.trim())[0]?.toUpperCase() || "?",
        "job-posted": posted
    };
    for (const [id, value] of Object.entries(fields)) document.getElementById(id).textContent = value;
    document.getElementById("job-posted-row").hidden = !posted;

    const description = document.getElementById("job-description");
    const headings = /^(about the company|about the role|responsibilities|qualifications|requirements|benefits):?$/i;
    description.replaceChildren();
    for (const line of String(job.description || "No description provided.").split(/(\r\n|\r|\n)/)) {
        if (headings.test(line.trim())) {
            const heading = document.createElement("strong");
            heading.textContent = line;
            description.append(heading);
        } else {
            description.append(line);
        }
    }
    jobDetail.hidden = false;
}

// Stage 3A: Retry loading without submitting an application or altering the note.
const retryJob = document.getElementById('retry-job');
let jobLoading = false;
async function loadJob() {
    if (jobLoading) return;
    if (!Number.isInteger(jobId) || jobId <= 0) {
        showPageMessage('That job could not be found.');
        return;
    }
    jobLoading = true;
    retryJob.hidden = true;
    retryJob.disabled = true;
    currentJob = null;
    applyJobLink.hidden = true;
    alreadyAppliedButton.hidden = true;
    jobFeedbackBtn.hidden = true;
    jobActions.hidden = true;
    confirmation.hidden = true;
    jobDetail.hidden = true;
    jobDetail.setAttribute('aria-busy', 'true');
    showPageMessage('Loading job...');
    try {
        // Only a 401 means logged out. A profile/server failure must not ask the user to log in again.
        let profile = null;
        let accountFailed = false;
        try {
            const profileResponse = await fetch('/api/profile');
            if (profileResponse.ok) {
                profile = await profileResponse.json();
                if (!profile || !['job_seeker', 'employer'].includes(profile.role)) accountFailed = true;
            } else if (profileResponse.status !== 401) {
                accountFailed = true;
            }
        } catch (error) {
            accountFailed = true;
        }
        const response = await fetch(`/api/jobs/${jobId}`);
        const job = await response.json();
        if (!response.ok) {
            showPageMessage(job.message || 'Could not load that job.');
            retryJob.hidden = response.status === 404;
            return;
        }
        if (!job || typeof job !== 'object' || Array.isArray(job) || typeof job.title !== 'string') {
            throw new Error('Unexpected job response.');
        }
        renderJob(job);
        pageMessage.hidden = true;
        if (accountFailed) {
            showPageMessage('Could not verify your account. Please retry before applying.');
            retryJob.hidden = false;
            return;
        }
        if (job.alreadyApplied) {
            showConfirmation(job.applicationStatus);
            return;
        }
        if (job.status !== 'open') {
            showPageMessage('This job is not open for applications.');
            return;
        }
        if (!profile) {
            showPageMessage('Log in as a job seeker to apply for this job.');
            return;
        }
        if (profile.role !== 'job_seeker') {
            showPageMessage('Employers can post jobs, but only job seekers can apply.');
            return;
        }
        currentJob = job;
        applyJobLink.href = `apply.html?id=${jobId}`;
        applyJobLink.hidden = false;
        jobFeedbackBtn.hidden = false;
        jobActions.hidden = false;
    } catch (error) {
        console.error('Job detail error:', error);
        showPageMessage('Could not load that job. Please try again.');
        retryJob.hidden = false;
    } finally {
        jobLoading = false;
        retryJob.disabled = false;
        jobDetail.setAttribute('aria-busy', 'false');
    }
}
retryJob.addEventListener('click', loadJob);

function renderJobFeedback(f) {
    const list = arr => (arr || []).map(x => `<li>${escapeHtml(x)}</li>`).join('');
    const gaps = (f.gapsVsPosting || [])
        .map(g => `<li><strong>${escapeHtml(g.requirement)}</strong> [${escapeHtml(g.status)}]<br><em>Resume evidence:</em> ${escapeHtml(g.evidence)}</li>`)
        .join('');
    const edits = (f.suggestedEdits || [])
        .map(e => `<li><strong>${escapeHtml(e.section)}:</strong> ${escapeHtml(e.suggestion)}</li>`)
        .join('');

    return `
        <div class="feedback-card">
            <h3>Resume score: ${escapeHtml(String(f.overallScore))}/100${f.matchScore != null ? ` | Job match: ${escapeHtml(String(f.matchScore))}/100` : ''}</h3>
            <p>${escapeHtml(f.summary)}</p>
            <h4>Strengths</h4><ul>${list(f.strengths)}</ul>
            ${gaps ? `<h4>Gaps vs. the job posting</h4><ul>${gaps}</ul>` : ''}
            <h4>Suggested edits</h4><ul>${edits}</ul>
            <h4>ATS tips</h4><ul>${list(f.atsTips)}</ul>
        </div>`;
}

if (jobFeedbackBtn && jobFeedbackPanel) {
    jobFeedbackBtn.addEventListener('click', async () => {
        if (!currentJob || jobFeedbackBtn.disabled) return;
        const jobPosting = [
            `Job title: ${currentJob.title || 'Not provided'}`,
            `Company: ${currentJob.company_name || 'Not provided'}`,
            `Location: ${currentJob.location || 'Not provided'}`,
            `Category: ${currentJob.category || 'Not provided'}`,
            `Job type: ${currentJob.job_type || 'Not provided'}`,
            `Description and requirements:\n${currentJob.description || 'Not provided'}`
        ].join('\n');

        jobFeedbackBtn.disabled = true;
        jobFeedbackPanel.innerHTML = '<p>Analyzing your resume against this job...</p>';
        try {
            const res = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ jobPosting })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
            jobFeedbackPanel.innerHTML = renderJobFeedback(data);
        } catch (err) {
            jobFeedbackPanel.innerHTML = `<p class="feedback-error">Could not get feedback: ${escapeHtml(err.message)}</p>`;
        } finally {
            jobFeedbackBtn.disabled = false;
        }
    });
}

loadJob();

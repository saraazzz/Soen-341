const detail = document.getElementById("application-detail");
const pageMessage = document.getElementById("application-message");
const applicationId = Number(new URLSearchParams(window.location.search).get("id"));

function showApplicationMessage(text) {
    pageMessage.hidden = !text;
    pageMessage.textContent = text;
}

function renderApplication(application) {
    const company = application.company_name || "Company not listed";
    const fields = {
        "application-job-title": application.title || "Job title unavailable",
        "application-company": company,
        "application-company-initial": Array.from(String(company).trim())[0]?.toUpperCase() || "?",
        "application-recruiter": application.recruiter_name || "",
        "application-location": application.location || "Location not listed",
        "application-type": application.job_type || "Job type not listed",
        "application-submitted": formatDate(application.applied_at) || "Date unavailable",
        "application-updated": formatDate(application.updated_at) || "Date unavailable",
        "application-note": application.cover_note || "",
        "application-description": application.description || "",
        "application-resume-name": application.has_submitted_resume
            ? application.submitted_resume_original_name || "Submitted resume"
            : "No resume was submitted with this application."
    };
    for (const [id, value] of Object.entries(fields)) {
        document.getElementById(id).textContent = value;
    }

    const optionalRows = {
        "application-recruiter-row": application.recruiter_name,
        "application-updated-row": application.updated_at,
        "application-note-section": application.cover_note,
        "application-description-section": application.description
    };
    for (const [id, value] of Object.entries(optionalRows)) {
        document.getElementById(id).hidden = !value;
    }

    const status = document.getElementById("application-status");
    if (APPLICATION_STATUSES.includes(application.status)) {
        status.innerHTML = statusBadge(application.status);
    } else {
        status.textContent = application.status || "Unavailable";
    }

    const resumeLink = document.getElementById("application-resume-download");
    resumeLink.hidden = !application.has_submitted_resume;
    if (application.has_submitted_resume) {
        resumeLink.href = "/api/applications/" + encodeURIComponent(application.id) + "/resume";
    }

    document.getElementById("application-details-actions").hidden = !application.job_id;
    if (application.job_id) {
        document.getElementById("application-job-link").href = "job.html?id=" + encodeURIComponent(application.job_id);
    }

    detail.hidden = false;
}

async function loadApplication() {
    if (!Number.isInteger(applicationId) || applicationId <= 0) {
        showApplicationMessage("That application could not be found.");
        return;
    }

    showApplicationMessage("Checking your account...");
    try {
        const profile = await requireRole("job_seeker", "Employer_Dashboard.html");
        if (!profile) return;
        const response = await fetch("/api/applications/" + encodeURIComponent(applicationId));
        if (response.status === 401 || response.status === 403) {
            window.location.href = response.status === 401 ? "login.html" : "Employer_Dashboard.html";
            return;
        }
        const data = await response.json();
        if (!response.ok) {
            showApplicationMessage(data.message || "Could not load that application.");
            return;
        }
        showApplicationMessage("");
        renderApplication(data);
    } catch (error) {
        console.error("Application detail error:", error);
        showApplicationMessage("Could not load that application. Please try again.");
    }
}

loadApplication();

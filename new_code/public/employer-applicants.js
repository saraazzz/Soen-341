const applicantsList = document.getElementById("applicants-list");
const applicantsMessage = document.getElementById("applicants-message");
const applicantsTableBody = document.getElementById("applicants-table-body");
const applicantCards = document.getElementById("applicant-cards");
const statusFilter = document.getElementById("status-filter");
const jobFilter = document.getElementById("job-filter");
const searchInput = document.getElementById("applicant-search");
const dateSort = document.getElementById("date-sort");
const retryList = document.getElementById("retry-applicants");
const drawer = document.getElementById("applicant-drawer");
const drawerOverlay = document.getElementById("applicant-drawer-overlay");
const drawerContent = document.getElementById("drawer-content");
const drawerStatus = document.getElementById("drawer-status");
const drawerStatusMessage = document.getElementById("drawer-status-message");
const drawerSaveButton = document.getElementById("drawer-save-status");
let records = [];
let listLoading = false;
let statusSaving = false;
let activeApplicantId = null;
let returnFocus = null;
const selectedJobId = new URLSearchParams(window.location.search).get("job_id");

function showApplicantsMessage(text) {
    applicantsMessage.textContent = text;
    applicantsMessage.hidden = !text;
}

function safeExternalUrl(value) {
    try {
        const url = new URL(value);
        return ["http:", "https:"].includes(url.protocol) ? url.href : "";
    } catch {
        return "";
    }
}

function safeStoredFileUrl(value) {
    if (!value) return "";
    return `/${String(value).split(/[\\/]/).map(encodeURIComponent).join("/")}`;
}

function formatSalaryRange(applicant) {
    if (applicant.salary_min == null || applicant.salary_max == null) return "";
    const currency = applicant.salary_currency || "CAD";
    try {
        const format = new Intl.NumberFormat(undefined, {
            style: "currency",
            currency,
            maximumFractionDigits: 2
        });
        return `${format.format(Number(applicant.salary_min))} to ${format.format(Number(applicant.salary_max))}`;
    } catch {
        return `${applicant.salary_min} to ${applicant.salary_max} ${currency}`;
    }
}

function formatAvailabilityDate(value) {
    const dateParts = String(value).slice(0, 10).split("-").map(Number);
    if (dateParts.length !== 3 || dateParts.some(Number.isNaN)) return String(value);
    return new Date(dateParts[0], dateParts[1] - 1, dateParts[2]).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric"
    });
}

function applicantName(applicant) {
    return `${applicant.first_name || ""} ${applicant.last_name || ""}`.trim() || "Job seeker";
}

function applicantInitials(applicant) {
    const nameParts = applicantName(applicant).split(/\s+/);
    return nameParts.slice(0, 2).map(part => part[0]).join("").toUpperCase();
}

function updateStatistics() {
    document.getElementById("stat-total").textContent = String(records.length);
    document.getElementById("stat-review").textContent = String(records.filter(record => record.status === "Under Review").length);
    document.getElementById("stat-interview").textContent = String(records.filter(record => record.status === "Interview").length);
    document.getElementById("stat-offers").textContent = String(records.filter(record => record.status === "Offered").length);
}

function updateJobFilter() {
    const selectedValue = jobFilter.value || selectedJobId || "";
    const jobs = new Map();
    records.forEach(record => {
        if (record.job_id != null) {
            jobs.set(String(record.job_id), record.job_title || `Job posting ${record.job_id}`);
        }
    });
    if (selectedJobId && !jobs.has(String(selectedJobId))) {
        jobs.set(String(selectedJobId), `Job posting ${selectedJobId}`);
    }
    jobFilter.replaceChildren(new Option("All job postings", ""));
    [...jobs.entries()]
        .sort((left, right) => left[1].localeCompare(right[1]))
        .forEach(([id, title]) => jobFilter.add(new Option(title, id)));
    if ([...jobs.keys()].includes(String(selectedValue))) jobFilter.value = selectedValue;
}

function getVisibleRecords() {
    const search = searchInput.value.trim().toLocaleLowerCase();
    const visible = records.filter(record => {
        const name = applicantName(record).toLocaleLowerCase();
        const matchesSearch = !search || name.includes(search);
        const matchesStatus = !statusFilter.value || record.status === statusFilter.value;
        const matchesJob = !jobFilter.value || String(record.job_id) === jobFilter.value;
        return matchesSearch && matchesStatus && matchesJob;
    });
    const direction = dateSort.value === "oldest" ? 1 : -1;
    return visible.sort((left, right) => {
        const leftDate = new Date(left.applied_at || 0).getTime() || 0;
        const rightDate = new Date(right.applied_at || 0).getTime() || 0;
        return (leftDate - rightDate) * direction;
    });
}

function statusOptions(currentStatus) {
    const unknown = APPLICATION_STATUSES.includes(currentStatus)
        ? ""
        : `<option value="" selected disabled>${escapeHtml(currentStatus || "Select a status")}</option>`;
    return unknown + APPLICATION_STATUSES.map(status => `
        <option value="${escapeHtml(status)}" ${status === currentStatus ? "selected" : ""}>${escapeHtml(status)}</option>
    `).join("");
}

function applicantRow(applicant) {
    const name = applicantName(applicant);
    return `
        <tr>
            <td data-label="Applicant">
                <div class="applicant-identity">
                    <span class="applicant-avatar" aria-hidden="true">${escapeHtml(applicantInitials(applicant))}</span>
                    <span class="applicant-identity-text"><strong>${escapeHtml(name)}</strong><small>${escapeHtml(applicant.email || "Email not provided")}</small></span>
                </div>
            </td>
            <td data-label="Job applied for">${escapeHtml(applicant.job_title || "Job title unavailable")}</td>
            <td data-label="Application date">${escapeHtml(formatDate(applicant.applied_at) || "Date unavailable")}</td>
            <td data-label="Status">${statusBadge(applicant.status || "Unavailable")}</td>
            <td data-label="Action"><button class="view-applicant-button" type="button" data-applicant-id="${escapeHtml(applicant.id)}">View details <i class="bi bi-arrow-up-right" aria-hidden="true"></i></button></td>
        </tr>`;
}

function applicantCard(applicant) {
    const name = applicantName(applicant);
    return `
        <article class="applicant-mobile-card">
            <div class="applicant-mobile-top">
                <span class="applicant-avatar" aria-hidden="true">${escapeHtml(applicantInitials(applicant))}</span>
                <div><h2>${escapeHtml(name)}</h2><p>${escapeHtml(applicant.email || "Email not provided")}</p></div>
                ${statusBadge(applicant.status || "Unavailable")}
            </div>
            <p class="mobile-job-title">${escapeHtml(applicant.job_title || "Job title unavailable")}</p>
            <p class="mobile-applied-date"><i class="bi bi-calendar3" aria-hidden="true"></i> ${escapeHtml(formatDate(applicant.applied_at) || "Date unavailable")}</p>
            <button class="view-applicant-button" type="button" data-applicant-id="${escapeHtml(applicant.id)}">View details <i class="bi bi-arrow-up-right" aria-hidden="true"></i></button>
        </article>`;
}

function renderApplicants() {
    const visible = getVisibleRecords();
    applicantsTableBody.innerHTML = visible.map(applicantRow).join("");
    applicantCards.innerHTML = visible.map(applicantCard).join("");
    updateStatistics();

    if (!visible.length) {
        if (records.length) {
            showApplicantsMessage("No applicants match your current search and filters.");
        } else {
            showApplicantsMessage("No one has applied to your jobs yet.");
        }
        applicantsList.hidden = true;
    } else {
        showApplicantsMessage("");
        applicantsList.hidden = false;
    }

    applicantsList.querySelectorAll(".view-applicant-button").forEach(button => {
        button.addEventListener("click", () => openApplicant(button.dataset.applicantId, button));
    });
}

function detailLine(label, value) {
    if (!value) return "";
    return `<div class="drawer-detail"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function detailLink(label, href, icon) {
    if (!href) return "";
    return `<a class="drawer-document-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"><i class="bi ${icon}" aria-hidden="true"></i>${escapeHtml(label)}<i class="bi bi-arrow-up-right" aria-hidden="true"></i></a>`;
}

function renderApplicantDetails(applicant) {
    const linkedinUrl = safeExternalUrl(applicant.linkedin_url);
    const portfolioUrl = safeExternalUrl(applicant.portfolio_url);
    const workAuthorization = {
        authorized_no_sponsorship: "Authorized to work; no sponsorship required",
        authorized_sponsorship: "Authorized to work; sponsorship required",
        not_authorized: "Not currently authorized to work"
    }[applicant.work_authorization] || "";
    const salaryRange = formatSalaryRange(applicant);
    const submittedResumeUrl = applicant.has_submitted_resume
        ? `/api/employer/applications/${encodeURIComponent(applicant.id)}/resume`
        : "";
    const legacyResumeUrl = !applicant.has_submitted_resume ? safeStoredFileUrl(applicant.resume_path) : "";
    const additionalDocumentUrl = applicant.has_additional_document
        ? `/api/employer/applications/${encodeURIComponent(applicant.id)}/additional-document`
        : "";

    drawerContent.innerHTML = `
        <section class="drawer-profile">
            <span class="applicant-avatar applicant-avatar-large" aria-hidden="true">${escapeHtml(applicantInitials(applicant))}</span>
            <div><h3>${escapeHtml(applicantName(applicant))}</h3><p>${escapeHtml(applicant.job_title || "Job title unavailable")}</p></div>
        </section>
        <section class="drawer-section">
            <h3>Contact information</h3>
            <dl class="drawer-details">
                ${detailLine("Email", applicant.email)}
                ${detailLine("Phone", applicant.phone)}
                ${detailLine("Address", [applicant.address, applicant.postal_code].filter(Boolean).join(", "))}
            </dl>
            <div class="drawer-links">
                ${detailLink("LinkedIn profile", linkedinUrl, "bi-linkedin")}
                ${detailLink("Portfolio / work sample", portfolioUrl, "bi-box-arrow-up-right")}
            </div>
        </section>
        <section class="drawer-section">
            <h3>Application details</h3>
            ${applicant.cover_note ? `<div class="drawer-long-text"><strong>Cover note</strong><p>${escapeHtml(applicant.cover_note)}</p></div>` : ""}
            ${applicant.relevant_experience ? `<div class="drawer-long-text"><strong>Relevant experience</strong><p>${escapeHtml(applicant.relevant_experience)}</p></div>` : ""}
            <dl class="drawer-details">
                ${detailLine("Work authorization", workAuthorization)}
                ${detailLine("Availability date", applicant.availability_date ? formatAvailabilityDate(applicant.availability_date) : "")}
                ${detailLine("Salary expectations (per year)", salaryRange)}
                ${detailLine("Applied", formatDate(applicant.applied_at))}
            </dl>
        </section>
        <section class="drawer-section">
            <h3>Documents</h3>
            <div class="drawer-links">
                ${detailLink(applicant.has_submitted_resume
                    ? `View submitted resume${applicant.submitted_resume_original_name ? ` (${applicant.submitted_resume_original_name})` : ""}`
                    : applicant.resume_path ? `View resume (${resumeDisplayName(applicant.resume_path)})` : "", submittedResumeUrl || legacyResumeUrl, "bi-file-earmark-person")}
                ${detailLink(applicant.has_additional_document
                    ? `View additional document (${applicant.additional_document_name || "attached file"})`
                    : "", additionalDocumentUrl, "bi-paperclip")}
            </div>
            ${!applicant.has_submitted_resume && !applicant.resume_path && !applicant.has_additional_document
                ? '<p class="drawer-muted">No documents were submitted with this application.</p>'
                : ""}
        </section>`;
}

function openApplicant(applicationId, trigger) {
    const applicant = records.find(record => String(record.id) === String(applicationId));
    if (!applicant) return;
    activeApplicantId = String(applicant.id);
    returnFocus = trigger || document.activeElement;
    document.getElementById("drawer-name").textContent = applicantName(applicant);
    document.getElementById("drawer-job-title").textContent = applicant.job_title || "Job title unavailable";
    renderApplicantDetails(applicant);
    drawerStatus.innerHTML = statusOptions(applicant.status);
    drawerStatusMessage.hidden = true;
    drawer.hidden = false;
    drawerOverlay.hidden = false;
    document.body.classList.add("drawer-open");
    document.getElementById("drawer-close").focus();
}

function closeApplicantDrawer() {
    drawer.hidden = true;
    drawerOverlay.hidden = true;
    document.body.classList.remove("drawer-open");
    activeApplicantId = null;
    if (returnFocus && typeof returnFocus.focus === "function") returnFocus.focus();
}

async function saveStatus(applicationId, status) {
    if (statusSaving || listLoading) return;
    const record = records.find(item => String(item.id) === String(applicationId));
    if (!record || !APPLICATION_STATUSES.includes(status)) return;
    if (record.status === status) {
        drawerStatusMessage.hidden = false;
        drawerStatusMessage.textContent = "This status is already saved.";
        return;
    }

    statusSaving = true;
    statusFilter.disabled = true;
    jobFilter.disabled = true;
    searchInput.disabled = true;
    dateSort.disabled = true;
    drawerStatus.disabled = true;
    drawerSaveButton.disabled = true;
    drawerSaveButton.textContent = "Saving...";
    drawerStatusMessage.hidden = false;
    drawerStatusMessage.className = "save-message";
    drawerStatusMessage.textContent = "Saving status...";

    try {
        const response = await fetch(`/api/employer/applications/${encodeURIComponent(applicationId)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status })
        });
        if (response.status === 401 || response.status === 403) {
            window.location.href = response.status === 401 ? "login.html" : "Dashboard.html";
            return;
        }
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not save the status.");
        record.status = status;
        renderApplicants();
        drawerStatusMessage.textContent = `Application status saved as ${status}.`;
        renderApplicantDetails(record);
    } catch (error) {
        drawerStatusMessage.className = "save-message error";
        drawerStatusMessage.textContent = error.message || "Could not save the status. Please try again.";
    } finally {
        statusSaving = false;
        statusFilter.disabled = false;
        jobFilter.disabled = false;
        searchInput.disabled = false;
        dateSort.disabled = false;
        drawerStatus.disabled = false;
        drawerSaveButton.disabled = false;
        drawerSaveButton.textContent = "Save status";
    }
}

function setFiltersDisabled(disabled) {
    statusFilter.disabled = disabled;
    jobFilter.disabled = disabled;
    searchInput.disabled = disabled;
    dateSort.disabled = disabled;
}

async function loadApplicants() {
    if (listLoading || statusSaving) return;
    listLoading = true;
    setFiltersDisabled(true);
    retryList.hidden = true;
    retryList.disabled = true;
    applicantsList.setAttribute("aria-busy", "true");
    showApplicantsMessage("Checking your account and loading applications...");
    try {
        const profile = await requireRole("employer", "Dashboard.html");
        if (!profile) return;
        const response = await fetch("/api/employer/applications");
        if (response.status === 401 || response.status === 403) {
            window.location.href = response.status === 401 ? "login.html" : "Dashboard.html";
            return;
        }
        if (!response.ok) throw new Error("Could not load applications. Please try again.");
        const data = await response.json();
        if (!Array.isArray(data) || data.some(item => !item || typeof item !== "object" || Array.isArray(item))) {
            throw new Error("Could not read the applications. Please try again.");
        }
        records = data;
        updateJobFilter();
        setFiltersDisabled(false);
        renderApplicants();
    } catch (error) {
        showApplicantsMessage(error.message || "Could not load applications. Please try again.");
        retryList.hidden = false;
    } finally {
        listLoading = false;
        retryList.disabled = false;
        applicantsList.setAttribute("aria-busy", "false");
    }
}

statusFilter.addEventListener("change", renderApplicants);
jobFilter.addEventListener("change", renderApplicants);
searchInput.addEventListener("input", renderApplicants);
dateSort.addEventListener("change", renderApplicants);
retryList.addEventListener("click", loadApplicants);
drawerSaveButton.addEventListener("click", () => {
    if (activeApplicantId) saveStatus(activeApplicantId, drawerStatus.value);
});
document.getElementById("drawer-close").addEventListener("click", closeApplicantDrawer);
drawerOverlay.addEventListener("click", closeApplicantDrawer);
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !drawer.hidden) closeApplicantDrawer();
});
loadApplicants();

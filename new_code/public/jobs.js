const jobsList = document.getElementById("jobs-list");
const jobsState = document.getElementById("jobs-state");
const emptyIcon = document.getElementById("jobs-empty-icon");
const emptyHelp = document.getElementById("jobs-empty-help");
const activeFiltersSection = document.getElementById("active-filters");
const activeFilterChips = document.getElementById("active-filter-chips");
const jobsMessage = document.getElementById("jobs-message");
const retryJobs = document.getElementById("retry-jobs");

const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");

const filterLocation = document.getElementById("filter-location");
const filterType = document.getElementById("filter-type");
const filterCategory = document.getElementById("filter-category");
const filterCompany = document.getElementById("filter-company");
const filterDate = document.getElementById("filter-date");

const applyFiltersBtn = document.getElementById("apply-filters-btn");
const clearFiltersBtn = document.getElementById("clear-filters-btn");
const matchingJobsCount = document.getElementById("matching-jobs-count");
const scoreCvBtn = document.getElementById("score-cv-btn");
const loadOnlineBtn = document.getElementById("load-online-btn");
const sortJobsSelect = document.getElementById("sort-jobs");
const cvScoreStatus = document.getElementById("cv-score-status");
const cvScoreMessage = document.getElementById("cv-score-message");
const cvScoreCheck = document.getElementById("cv-score-check");
const onlineJobsStatus = document.getElementById("online-jobs-status");
const scoreCvLabel = scoreCvBtn.querySelector(".jobs-score-label");
const scoreCvIcon = scoreCvBtn.querySelector(".jobs-score-icon");
const scoreCvSpinner = scoreCvBtn.querySelector(".jobs-score-spinner");

let allLoadedJobs = [];
let cvScores = {};
let jobsRequestVersion = 0;
let lastJobsQuery = "";

const filterControls = {
    query: searchInput,
    location: filterLocation,
    type: filterType,
    category: filterCategory,
    company: filterCompany,
    date: filterDate
};
const appliedFilters = Object.fromEntries(Object.keys(filterControls).map(key => [key, ""]));
const relativeDate = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });

function showJobsMessage(message, empty = false) {
    jobsState.hidden = false;
    jobsMessage.textContent = message;
    emptyIcon.hidden = !empty;
    emptyHelp.hidden = !empty;
}

function renderActiveFilters() {
    activeFilterChips.replaceChildren();
    for (const [key, value] of Object.entries(appliedFilters)) {
        if (!value) continue;
        const control = filterControls[key];
        const label = Array.from(control.options || []).find(option => option.value === value)?.textContent || value;
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "jobs-filter-chip";
        chip.textContent = label;
        chip.setAttribute("aria-label", `Remove filter: ${label}`);
        const icon = document.createElement("span");
        icon.textContent = "×";
        icon.setAttribute("aria-hidden", "true");
        chip.append(icon);
        chip.addEventListener("click", () => {
            appliedFilters[key] = "";
            control.value = "";
            renderFilteredJobs();
            (activeFilterChips.firstElementChild || applyFiltersBtn).focus();
        });
        activeFilterChips.append(chip);
    }
    activeFiltersSection.hidden = !activeFilterChips.childElementCount;
}

function postedLabel(job) {
    // External sources substitute the fetch time when no publication date is supplied.
    if (job.isExternal || !job.created_at) return "";
    const posted = new Date(job.created_at).getTime();
    if (!Number.isFinite(posted) || posted > Date.now()) return "";
    const days = Math.floor((Date.now() - posted) / 86400000);
    return `Posted ${relativeDate.format(-days, "day")}`;
}

function pastelIndex(job) {
    const key = String(job.isExternal ? job.externalUrl || job.title || job.id : job.id ?? job.title ?? "");
    let hash = 0;
    for (const char of key) hash = (hash * 31 + char.codePointAt(0)) >>> 0;
    return hash % 5;
}

function populateFilterOptions(jobs) {
    if (!Array.isArray(jobs) || jobs.length === 0) return;

    // Helper to populate select with unique sorted values
    function fillSelect(selectEl, values, placeholder) {
        if (!selectEl) return;
        const currentVal = selectEl.value;
        const unique = Array.from(new Set(values.filter(Boolean).map(v => String(v).trim()))).sort();
        selectEl.innerHTML = `<option value="">${placeholder}</option>` +
            unique.map(val => `<option value="${escapeHtml(val)}">${escapeHtml(val)}</option>`).join("");
        if (currentVal && unique.includes(currentVal)) {
            selectEl.value = currentVal;
        }
    }

    fillSelect(filterLocation, jobs.map(j => j.location), "Location");
    fillSelect(filterCategory, jobs.map(j => j.category), "Category");
    fillSelect(filterCompany, jobs.map(j => j.company_name), "Company");
}

function jobDestination(job) {
    if (job.isExternal && job.externalUrl) {
        try {
            const url = new URL(job.externalUrl);
            if (url.protocol === "https:" || url.protocol === "http:") return url.href;
        } catch {
            // Fall back to the existing job-details route for malformed URLs.
        }
    }
    return `job.html?id=${encodeURIComponent(job.id)}`;
}

function matchTier(score) {
    if (score >= 80) return "high";
    if (score >= 60) return "moderate";
    if (score >= 40) return "developing";
    return "low";
}

function showCvScoreStatus(message, state) {
    cvScoreStatus.dataset.state = state;
    cvScoreCheck.hidden = state !== "success";
    cvScoreMessage.textContent = message;
}

function setCvScoring(scoring) {
    scoreCvBtn.disabled = scoring;
    scoreCvIcon.hidden = scoring;
    scoreCvSpinner.hidden = !scoring;
    scoreCvLabel.textContent = scoring ? "Scoring jobs…" : "Score jobs against my CV";
}

function renderJobs(jobsToRender) {
    const count = jobsToRender.length;
    matchingJobsCount.textContent = `· ${count} result${count === 1 ? "" : "s"}`;
    renderActiveFilters();

    if (!count) {
        jobsList.innerHTML = "";
        showJobsMessage("No matching jobs found.", true);
        return;
    }

    jobsState.hidden = true;
    jobsList.innerHTML = jobsToRender.map(job => {
        const company = String(job.company_name || "Company");
        const initial = Array.from(company.trim())[0]?.toUpperCase() || "?";
        const title = escapeHtml(job.title || "Untitled job");
        const score = cvScores[job.id];
        const posted = postedLabel(job);
        const scoreMarkup = Number.isFinite(score)
            ? `<span class="jobs-match-score jobs-match-${matchTier(score)}"><i class="bi bi-bar-chart-fill" aria-hidden="true"></i> ${score}% CV match</span>`
            : "";
        const dateMarkup = posted ? `<span class="jobs-posted"><i class="bi bi-calendar3" aria-hidden="true"></i> ${escapeHtml(posted)}</span>` : "";
        const target = job.isExternal ? 'target="_blank" rel="noopener noreferrer"' : "";

        return `
            <article class="jobs-card">
                <div class="jobs-card-main jobs-pastel-${pastelIndex(job)}">
                    <div class="jobs-card-top">
                        <span class="jobs-initial" aria-hidden="true">${escapeHtml(initial)}</span>
                        <div class="jobs-card-badges">
                            ${job.isExternal ? '<span>Online</span>' : ""}
                            ${job.job_type ? `<span>${escapeHtml(job.job_type)}</span>` : ""}
                        </div>
                    </div>
                    <h3>${title}</h3>
                    <p>${escapeHtml(company)}</p>
                    <p class="jobs-location"><i class="bi bi-geo-alt" aria-hidden="true"></i> ${escapeHtml(job.location || "Location not listed")}</p>
                </div>
                ${dateMarkup || scoreMarkup ? `<div class="jobs-card-meta">${dateMarkup}${scoreMarkup}</div>` : ""}
                <a class="jobs-primary jobs-view" href="${escapeHtml(jobDestination(job))}" ${target}
                   aria-label="View job: ${title}${job.isExternal ? " (opens in a new tab)" : ""}">
                    View job <span aria-hidden="true">→</span>
                </a>
            </article>`;
    }).join("");
}

function applyFilters() {
    for (const [key, control] of Object.entries(filterControls)) {
        appliedFilters[key] = control.value.trim();
    }
    renderFilteredJobs();
}

function renderFilteredJobs() {
    const query = appliedFilters.query.toLowerCase();
    const loc = appliedFilters.location.toLowerCase();
    const type = appliedFilters.type.toLowerCase();
    const cat = appliedFilters.category.toLowerCase();
    const comp = appliedFilters.company.toLowerCase();
    const days = Number(appliedFilters.date);

    const now = Date.now();

    const filtered = allLoadedJobs.filter((job) => {
        // Search query filter (matches title, company, location, category, or description)
        if (query) {
            const matchesQuery =
                (job.title && job.title.toLowerCase().includes(query)) ||
                (job.company_name && job.company_name.toLowerCase().includes(query)) ||
                (job.location && job.location.toLowerCase().includes(query)) ||
                (job.category && job.category.toLowerCase().includes(query)) ||
                (job.description && job.description.toLowerCase().includes(query));
            if (!matchesQuery) return false;
        }

        // Location filter
        if (loc && (!job.location || !job.location.toLowerCase().includes(loc))) {
            return false;
        }

        // Job type filter
        if (type && (!job.job_type || job.job_type.toLowerCase() !== type)) {
            return false;
        }

        // Category filter
        if (cat && (!job.category || job.category.toLowerCase() !== cat)) {
            return false;
        }

        // Company filter
        if (comp && (!job.company_name || job.company_name.toLowerCase() !== comp)) {
            return false;
        }

        // Date posted filter
        if (days > 0) {
            if (!job.created_at) return false;
            const createdAt = new Date(job.created_at).getTime();
            if (isNaN(createdAt)) return false;
            const diffDays = (now - createdAt) / (1000 * 60 * 60 * 24);
            if (diffDays > days) return false;
        }

        return true;
    });

    if (sortJobsSelect && sortJobsSelect.value === "best-match" && Object.keys(cvScores).length > 0) {
        filtered.sort((a, b) => (cvScores[b.id] ?? -1) - (cvScores[a.id] ?? -1));
    }

    renderJobs(filtered);
}

function clearFilters() {
    for (const control of Object.values(filterControls)) control.value = "";
    applyFilters();
}

async function loadJobs(query = "") {
    const version = ++jobsRequestVersion;
    lastJobsQuery = query;
    jobsList.innerHTML = "";
    jobsList.setAttribute("aria-busy", "true");
    retryJobs.hidden = true;
    if (matchingJobsCount) matchingJobsCount.textContent = "";
    activeFiltersSection.hidden = true;
    showJobsMessage("Loading jobs...");

    try {
        const profileResponse = await fetch("/api/profile");
        if (version !== jobsRequestVersion) return;
        if (profileResponse.status === 401) {
            window.location.href = "login.html";
            return;
        }
        if (!profileResponse.ok) throw new Error("Could not verify your account. Please retry.");
        const profile = await profileResponse.json();
        if (version !== jobsRequestVersion) return;
        if (!profile || !["job_seeker", "employer"].includes(profile.role)) {
            throw new Error("Could not verify your account. Please retry.");
        }
        if (profile.role !== "job_seeker") {
            window.location.href = "Employer_Dashboard.html";
            return;
        }

        const response = await fetch("/api/jobs");
        if (version !== jobsRequestVersion) return;
        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }

        const data = await response.json();
        if (version !== jobsRequestVersion) return;
        if (!response.ok) throw new Error(data.message || "Could not load jobs.");
        if (!Array.isArray(data) || data.some(job => !job || typeof job !== "object" || Array.isArray(job))) {
            throw new Error("Could not read the job results. Please retry.");
        }

        allLoadedJobs = data;
        populateFilterOptions(allLoadedJobs);
        renderFilteredJobs();

    } catch (error) {
        if (version !== jobsRequestVersion) return;
        console.error("Job list error:", error);
        showJobsMessage(error.message || "Could not load jobs. Please retry.");
        retryJobs.hidden = false;
    } finally {
        if (version === jobsRequestVersion) jobsList.setAttribute("aria-busy", "false");
    }
}

// Event Listeners
if (searchForm) {
    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        applyFilters();
    });
}

if (applyFiltersBtn) {
    applyFiltersBtn.addEventListener("click", () => {
        applyFilters();
    });
}

if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", () => {
        clearFilters();
        applyFiltersBtn.focus();
    });
}

retryJobs.addEventListener("click", () => loadJobs(lastJobsQuery));

if (sortJobsSelect) {
    sortJobsSelect.addEventListener("change", renderFilteredJobs);
}

if (loadOnlineBtn) {
    loadOnlineBtn.addEventListener("click", async () => {
        if (loadOnlineBtn.disabled) return;
        loadOnlineBtn.disabled = true;
        onlineJobsStatus.textContent = "Loading online jobs…";
        try {
            const res = await fetch("/api/external-jobs");
            const onlineJobs = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(onlineJobs.message || "Could not load online jobs.");
            if (!Array.isArray(onlineJobs)) throw new Error("Unexpected response from online job board.");

            // Keep local jobs and replace any previously loaded online jobs
            for (const job of allLoadedJobs) {
                if (job.isExternal) delete cvScores[job.id];
            }
            const localJobs = allLoadedJobs.filter(j => !j.isExternal);
            allLoadedJobs = [...localJobs, ...onlineJobs];
            populateFilterOptions(allLoadedJobs);
            renderFilteredJobs();
            onlineJobsStatus.textContent = `Loaded ${onlineJobs.length} online jobs. Click "Score jobs against my CV" to rank them.`;
        } catch (err) {
            onlineJobsStatus.textContent = err.message || "Could not load online jobs.";
        } finally {
            loadOnlineBtn.disabled = false;
        }
    });
}

if (scoreCvBtn) {
    scoreCvBtn.addEventListener("click", async () => {
        if (scoreCvBtn.disabled) return;
        setCvScoring(true);
        showCvScoreStatus("Scoring open jobs against your uploaded resume…", "loading");
        try {
            const scoredJobs = allLoadedJobs;
            const res = await fetch("/api/feedback/score-jobs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ jobs: scoredJobs })
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || `Could not score jobs (${res.status})`);
            // Online providers reuse positional IDs. A refreshed listing must be scored again.
            const currentJobs = new Set(allLoadedJobs);
            cvScores = Object.fromEntries(scoredJobs
                .filter(job => currentJobs.has(job) && Number.isFinite(data.scores?.[job.id]))
                .map(job => [job.id, data.scores[job.id]]));
            if (sortJobsSelect) {
                sortJobsSelect.hidden = false;
                sortJobsSelect.value = "best-match";
            }
            renderFilteredJobs();
            const count = Object.keys(cvScores).length;
            if (count) {
                const jobCount = count < scoredJobs.length
                    ? `${count} of ${scoredJobs.length} jobs`
                    : `${count} open job${count === 1 ? "" : "s"}`;
                const details = scoredJobs.some(job => !job.isExternal && Number.isFinite(cvScores[job.id]))
                    ? " Open a CareerConnect job for detailed AI feedback."
                    : "";
                showCvScoreStatus(`Scored ${jobCount} against your CV.${details}`, "success");
            } else {
                showCvScoreStatus(scoredJobs.length ? "No CV match scores were returned." : "No open jobs to score.", "info");
            }
        } catch (err) {
            showCvScoreStatus(err.message || "Could not score jobs against your CV.", "error");
        } finally {
            setCvScoring(false);
        }
    });
}

loadJobs();

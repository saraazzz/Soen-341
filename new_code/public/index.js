const jobsList = document.getElementById("jobs-list");
const jobsState = document.getElementById("jobs-state");
const jobsMessage = document.getElementById("jobs-message");
const jobsStateIcon = document.getElementById("jobs-state-icon");
const retryJobs = document.getElementById("retry-jobs");
const resultsCount = document.getElementById("results-count");
const resultsTitle = document.getElementById("results-title");
const searchForm = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchButton = searchForm.querySelector("button");
const accountLink = document.getElementById("account-link");
const registerLink = document.getElementById("register-link");
const mobileNavToggle = document.getElementById("mobile-nav-toggle");
const publicNav = document.getElementById("public-nav");
const loadMoreJobsButton = document.getElementById("load-more-jobs");
let lastQuery = "";
let requestVersion = 0;
let currentJobs = [];
let visibleJobCount = 0;
const JOBS_PER_PAGE = 3;

function showJobsMessage(message, { error = false, retry = false } = {}) {
    jobsList.replaceChildren();
    jobsList.setAttribute("aria-busy", "false");
    jobsState.hidden = false;
    jobsState.classList.toggle("is-error", error);
    jobsStateIcon.className = `bi ${error ? "bi-exclamation-circle" : "bi-search"}`;
    jobsMessage.textContent = message;
    retryJobs.hidden = !retry;
}

function jobCard(job) {
    const card = document.createElement("a");
    card.className = "landing-job-card";
    card.href = `job.html?id=${encodeURIComponent(job.id)}`;

    const header = document.createElement("div");
    header.className = "landing-job-header";
    const icon = document.createElement("span");
    icon.className = "landing-job-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = '<i class="bi bi-briefcase"></i>';
    const company = document.createElement("span");
    company.className = "landing-job-company";
    company.textContent = job.company_name || "Company";
    header.append(icon, company);

    const title = document.createElement("h3");
    title.textContent = job.title || "Untitled opportunity";
    const metadata = document.createElement("p");
    metadata.className = "landing-job-meta";
    const location = document.createElement("span");
    location.innerHTML = '<i class="bi bi-geo-alt" aria-hidden="true"></i> ';
    location.append(document.createTextNode(job.location || "Location not listed"));
    const type = document.createElement("span");
    type.innerHTML = '<i class="bi bi-clock" aria-hidden="true"></i> ';
    type.append(document.createTextNode(job.job_type || "Type not listed"));
    metadata.append(location, type);

    const footer = document.createElement("span");
    footer.className = "landing-job-footer";
    footer.innerHTML = 'View opportunity <i class="bi bi-arrow-up-right" aria-hidden="true"></i>';
    card.append(header, title, metadata, footer);
    return card;
}

function renderJobs(jobs, query) {
    currentJobs = jobs;
    visibleJobCount = 0;
    if (!jobs.length) {
        resultsCount.textContent = "";
        loadMoreJobsButton.hidden = true;
        showJobsMessage(query
            ? "No open opportunities match that search. Try another title, company, or location."
            : "There are no open opportunities to show right now. Please check back soon.");
        return;
    }

    jobsState.hidden = true;
    jobsMessage.textContent = "";
    jobsState.classList.remove("is-error");
    jobsList.setAttribute("aria-busy", "false");
    showMoreJobs();
    resultsTitle.textContent = query ? "Search results" : "Recently shared opportunities";
}

function showMoreJobs() {
    const nextJobs = currentJobs.slice(visibleJobCount, visibleJobCount + JOBS_PER_PAGE);
    nextJobs.forEach(job => jobsList.append(jobCard(job)));
    visibleJobCount += nextJobs.length;
    const remaining = currentJobs.length - visibleJobCount;
    resultsCount.textContent = remaining
        ? `Showing ${visibleJobCount} of ${currentJobs.length} open opportunities`
        : currentJobs.length === 1 ? "1 open opportunity" : `${currentJobs.length} open opportunities`;
    loadMoreJobsButton.hidden = remaining <= 0;
}

async function loadJobs(query = "") {
    const version = ++requestVersion;
    lastQuery = query;
    searchButton.disabled = true;
    searchButton.setAttribute("aria-busy", "true");
    jobsList.replaceChildren();
    currentJobs = [];
    visibleJobCount = 0;
    loadMoreJobsButton.hidden = true;
    jobsList.setAttribute("aria-busy", "true");
    jobsState.hidden = false;
    jobsState.classList.remove("is-error");
    jobsStateIcon.className = "bi bi-arrow-repeat loading-icon";
    jobsMessage.textContent = "Finding open opportunities...";
    retryJobs.hidden = true;
    resultsCount.textContent = "";

    try {
        const response = await fetch(`/api/jobs?q=${encodeURIComponent(query)}`);
        const data = await response.json();
        if (version !== requestVersion) return;
        if (!response.ok) throw new Error(data.message || "Could not load opportunities.");
        if (!Array.isArray(data) || data.some(job => !job || typeof job !== "object" || Array.isArray(job))) {
            throw new Error("Could not read the opportunity results.");
        }
        renderJobs(data, query);
    } catch (error) {
        if (version !== requestVersion) return;
        console.error("Public job search error:", error);
        showJobsMessage(error.message || "Could not load opportunities. Please try again.", {
            error: true,
            retry: true
        });
    } finally {
        if (version === requestVersion) {
            searchButton.disabled = false;
            searchButton.setAttribute("aria-busy", "false");
        }
    }
}

async function showAccountLink() {
    try {
        const response = await fetch("/api/profile");
        if (!response.ok) return;

        const profile = await response.json();
        if (!profile || !["job_seeker", "employer"].includes(profile.role)) return;
        accountLink.textContent = "My Profile";
        accountLink.href = profile.role === "employer"
            ? "Employer_Profile.html"
            : "Profile.html";
        registerLink.hidden = true;
    } catch (error) {
        console.error("Account link error:", error);
    }
}

searchForm.addEventListener("submit", event => {
    event.preventDefault();
    loadJobs(searchInput.value.trim());
    const heading = document.getElementById("results-title");
    if (typeof heading.scrollIntoView === "function") {
        heading.scrollIntoView({ behavior: "smooth", block: "center" });
    }
});

retryJobs.addEventListener("click", () => loadJobs(lastQuery));
loadMoreJobsButton.addEventListener("click", showMoreJobs);

mobileNavToggle.addEventListener("click", () => {
    const isExpanded = mobileNavToggle.getAttribute("aria-expanded") === "true";
    mobileNavToggle.setAttribute("aria-expanded", String(!isExpanded));
    mobileNavToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
    publicNav.classList.toggle("is-open", !isExpanded);
});

publicNav.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", () => {
        publicNav.classList.remove("is-open");
        mobileNavToggle.setAttribute("aria-expanded", "false");
        mobileNavToggle.setAttribute("aria-label", "Open navigation");
    });
});

document.getElementById("copyright-year").textContent = String(new Date().getFullYear());

showAccountLink();
loadJobs("");

const matchForm = document.getElementById("match-form");
const skillList = document.getElementById("skill-list");
const skillHeading = document.getElementById("skill-heading");
const skillDetail = document.getElementById("skill-detail");
const recommendButton = document.getElementById("recommend-btn");
const recommendLabel = document.getElementById("recommend-label");
const matchMessage = document.getElementById("match-message");
const matchMessageText = document.getElementById("match-message-text");
const profileNoteText = document.getElementById("profile-note-text");
const profileNoteDetail = document.getElementById("profile-note-detail");
const retryMatches = document.getElementById("retry-matches");
const matchResults = document.getElementById("match-results");

const educationInput = document.getElementById("education");
const experienceInput = document.getElementById("experience");
const preferredTypeInput = document.getElementById("preferred-job-type");
const preferredLocationInput = document.getElementById("preferred-location");
const preferredCategoryInput = document.getElementById("preferred-category");
const preferencesNoteInput = document.getElementById("preferences-note");

function setStatus(message, state = "info") {
    const text = message || "";
    matchMessageText.textContent = text;
    matchMessage.dataset.state = state;
    matchMessage.hidden = text.length === 0;
}

function formPayload() {
    return {
        education: educationInput.value.trim(),
        experience: experienceInput.value.trim(),
        preferredJobType: preferredTypeInput.value,
        preferredLocation: preferredLocationInput.value.trim(),
        preferredCategory: preferredCategoryInput.value.trim(),
        preferencesNote: preferencesNoteInput.value.trim()
    };
}

function renderSkills(skills) {
    skillList.replaceChildren();
    skillHeading.textContent = skills.length ? "Saved skills" : "No skills saved yet";
    skillDetail.hidden = Boolean(skills.length);
    skillDetail.textContent = skills.length ? "" : "Add them on your profile so matches can use them.";
    skills.forEach((skill) => {
        const tag = document.createElement("span");
        tag.className = "match-skill";
        tag.textContent = skill;
        skillList.append(tag);
    });
}

function renderMatches(data) {
    matchResults.replaceChildren();
    matchResults.setAttribute("aria-busy", "false");
    const matches = Array.isArray(data.matches) ? data.matches : [];

    setStatus(matches.length ? "" : data.summary);
    if (matches.length === 0) {
        const empty = document.createElement("p");
        empty.className = "match-callout";
        const emptyIcon = document.createElement("i");
        emptyIcon.className = "bi bi-info-circle";
        emptyIcon.setAttribute("aria-hidden", "true");
        const emptyText = document.createElement("span");
        if (data.status === "no_open_jobs") {
            emptyText.textContent = "No open jobs are available to recommend.";
        } else if (data.status === "unavailable") {
            emptyText.textContent = "Those jobs are no longer open. Try again to refresh the list.";
        } else if (data.status === "unverified") {
            emptyText.textContent = "The suggestions could not be verified against open jobs. Try again.";
        } else {
            emptyText.textContent = "No suitable matches for this profile. Add skills, experience, education, or preferences and try again.";
        }
        empty.append(emptyIcon, emptyText);
        matchResults.append(empty);
        return;
    }

    const resultsHeading = document.createElement("h2");
    resultsHeading.className = "match-results-heading";
    resultsHeading.append(presentationIcon("bi-stars"), "Your personalized matches");

    const insights = document.createElement("section");
    insights.className = "match-insights";
    const insightsHeading = document.createElement("h3");
    insightsHeading.append(presentationIcon("bi-stars"), "AI insights");
    insights.append(insightsHeading);
    if (data.summary) {
        const summary = document.createElement("p");
        summary.textContent = data.summary;
        insights.append(summary);
    }

    const basis = document.createElement("p");
    basis.className = "match-insights-resume";
    const basisIcon = document.createElement("i");
    basisIcon.className = data.usedResume ? "bi bi-file-earmark-text" : "bi bi-file-earmark";
    basisIcon.setAttribute("aria-hidden", "true");
    const basisText = document.createElement("span");
    basisText.textContent = data.usedResume
        ? "A saved resume was included with your profile."
        : "No resume was included. These matches use your profile only.";
    basis.append(basisIcon, basisText);
    insights.append(basis);
    matchResults.append(resultsHeading, insights);

    const stack = document.createElement("div");
    stack.className = "match-results-stack";
    matches.forEach((match) => {
        const card = document.createElement("article");
        card.className = "jobs-card match-card";

        const header = document.createElement("header");
        header.className = "jobs-card-main jobs-pastel-0 match-card-header";
        const company = match.company || "Company";
        const initial = document.createElement("span");
        initial.className = "jobs-initial";
        initial.setAttribute("aria-hidden", "true");
        initial.textContent = Array.from(String(company).trim())[0]?.toUpperCase() || "?";

        const identity = document.createElement("div");
        identity.className = "match-card-identity";
        const title = document.createElement("h3");
        title.textContent = match.title || "Job";
        const companyName = document.createElement("p");
        companyName.textContent = company;
        const meta = document.createElement("div");
        meta.className = "match-meta";
        const location = document.createElement("span");
        location.append(presentationIcon("bi-geo-alt"), match.location || "Location not listed");
        const jobType = document.createElement("span");
        jobType.className = "match-employment-type";
        jobType.textContent = match.jobType || "Job type not listed";
        meta.append(location, jobType);
        identity.append(title, companyName, meta);
        header.append(initial, identity);

        if (Number.isFinite(match.matchScore)) {
            const score = document.createElement("div");
            score.className = "match-score-ring";
            score.style.setProperty("--match-score", `${match.matchScore}%`);
            const value = document.createElement("strong");
            value.textContent = `${match.matchScore}%`;
            const label = document.createElement("span");
            label.textContent = "match";
            score.append(value, " ", label);
            header.append(score);
        }

        const body = document.createElement("div");
        body.className = "match-card-body";
        card.append(header, body);

        if (match.excerpt) {
            body.append(analysisSection("About the opportunity", match.excerpt));
        }

        body.append(analysisSection("Why this matches", match.reason || ""));
        const panels = document.createElement("div");
        panels.className = "match-analysis-panels";
        appendList(panels, "Evidence from your profile", match.evidence, "match-evidence", "bi-clipboard-check");
        appendList(panels, "Gaps", match.gaps, "match-gaps", "bi-list-check");
        body.append(panels);

        if (match.href && match.jobId) {
            const link = document.createElement("a");
            link.href = match.href;
            link.className = "jobs-primary match-view-job";
            link.textContent = "View job";
            const arrow = document.createElement("span");
            arrow.setAttribute("aria-hidden", "true");
            arrow.textContent = "→";
            link.append(arrow);
            const footer = document.createElement("footer");
            footer.append(link);
            card.append(footer);
        }

        stack.append(card);
    });
    matchResults.append(stack);
}

function presentationIcon(name) {
    const icon = document.createElement("i");
    icon.className = `bi ${name}`;
    icon.setAttribute("aria-hidden", "true");
    return icon;
}

function analysisSection(title, text) {
    const section = document.createElement("section");
    section.className = "match-analysis-section";
    const heading = document.createElement("h4");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    section.append(heading, paragraph);
    return section;
}

function appendList(container, headingText, items, className, iconName) {
    const values = Array.isArray(items) ? items.filter(Boolean) : [];
    if (values.length === 0) return;
    const panel = document.createElement("section");
    panel.className = `match-analysis-panel ${className}`;
    const heading = document.createElement("h4");
    heading.append(presentationIcon(iconName), headingText);
    const list = document.createElement("ul");
    values.forEach((item) => {
        const line = document.createElement("li");
        line.textContent = item;
        list.append(line);
    });
    panel.append(heading, list);
    container.append(panel);
}

async function loadMatchProfile() {
    retryMatches.hidden = true;
    profileNoteText.textContent = "Loading your profile…";
    setStatus("");
    const response = await fetch("/api/job-matching/profile");
    if (response.status === 401) {
        window.location.href = "login.html";
        return;
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Could not load your profile.");

    educationInput.value = data.education || "";
    experienceInput.value = data.experience || "";
    preferredTypeInput.value = data.preferredJobType || "";
    preferredLocationInput.value = data.preferredLocation || "";
    preferredCategoryInput.value = data.preferredCategory || "";
    preferencesNoteInput.value = data.preferencesNote || "";
    renderSkills(Array.isArray(data.skills) ? data.skills : []);
    profileNoteText.textContent = data.hasResume
        ? "A resume is saved on your profile"
        : "No resume is saved";
    profileNoteDetail.textContent = data.hasResume
        ? "It will be included when it can be read."
        : "You can still get recommendations from your profile.";
    profileNoteDetail.hidden = false;
    recommendButton.disabled = false;
}

async function recommendJobs() {
    if (recommendButton.disabled) return;
    recommendButton.disabled = true;
    recommendLabel.textContent = "Finding matches…";
    retryMatches.hidden = true;
    matchResults.replaceChildren();
    matchResults.setAttribute("aria-busy", "true");
    setStatus("Comparing your profile with open jobs...");

    try {
        const response = await fetch("/api/job-matching", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(formPayload())
        });
        if (response.status === 401) {
            window.location.href = "login.html";
            return;
        }
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "Could not recommend jobs.");
        renderMatches(data);
    } catch (error) {
        setStatus(error.message || "Could not recommend jobs. Please try again.", "error");
        retryMatches.hidden = false;
    } finally {
        matchResults.setAttribute("aria-busy", "false");
        recommendButton.disabled = false;
        recommendLabel.textContent = "Recommend jobs";
    }
}

matchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    recommendJobs();
});

retryMatches.addEventListener("click", () => {
    if (recommendButton.disabled) {
        loadMatchProfile().catch(showProfileError);
    } else {
        recommendJobs();
    }
});

function showProfileError(error) {
    profileNoteText.textContent = "Profile unavailable";
    setStatus(error.message || "Could not load your profile.", "error");
    retryMatches.hidden = false;
}

loadMatchProfile().catch(showProfileError);

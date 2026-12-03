/**
 * Shared Navigation Component for CareerConnect
 * Centralizes the top header, sidebar navigation, hamburger toggle, and logout logic.
 */
(function () {
    const JOB_SEEKER_WORKSPACE_LINKS = [
        { label: "Dashboard", href: "Dashboard.html", icon: "house" },
        { label: "Jobs", href: "jobs.html", icon: "briefcase" },
        { label: "Job Matches", href: "job-matches.html", icon: "stars" },
        { label: "My Applications", href: "my-applications.html", icon: "clipboard-check" }
    ];

    const JOB_SEEKER_PERSONAL_LINKS = [
        { label: "My Profile", href: "Profile.html", icon: "person" },
        { label: "Settings", href: "settings.html", icon: "gear" },
        { label: "Logout", href: "#", icon: "box-arrow-right", id: "logout-link" }
    ];

    const EMPLOYER_LINKS = [
        { label: "My Profile", href: "Employer_Profile.html", icon: "person" },
        { label: "Post a Job", href: "employer-post-job.html", icon: "plus-circle" },
        { label: "Applicants", href: "employer-applicants.html", icon: "people" },
        { label: "Dashboard", href: "Employer_Dashboard.html", icon: "house" },
        { label: "Settings", href: "settings.html", icon: "gear" },
        { label: "Logout", href: "#", icon: "box-arrow-right", id: "logout-link" }
    ];

    function getActiveHref(currentFile) {
        const lower = currentFile.toLowerCase();
        if (lower === "job.html" || lower === "apply.html") return "jobs.html";
        if (lower === "application.html") return "my-applications.html";
        if (lower === "edit_profile.html") return "Profile.html";
        if (lower === "employer_edit_profile.html") return "Employer_Profile.html";
        return currentFile;
    }

    function getPageTitle(currentFile) {
        const lower = currentFile.toLowerCase();
        if (lower === "employer_dashboard.html") return "Recruiter Dashboard";
        if (lower === "employer-post-job.html") return "Post a Job";
        if (lower === "employer-applicants.html") return "Applicants";
        if (lower === "employer_profile.html") return "Company Profile";
        if (lower === "employer_edit_profile.html") return "Edit Company Profile";
        if (lower === "dashboard.html") return "Dashboard";
        if (lower === "jobs.html") return "Jobs";
        if (lower === "job.html") return "Job Details";
        if (lower === "apply.html") return "Apply for Job";
        if (lower === "job-matches.html") return "Job Matches";
        if (lower === "my-applications.html") return "My Applications";
        if (lower === "application.html") return "Application Details";
        if (lower === "profile.html") return "My Profile";
        if (lower === "edit_profile.html") return "Edit Profile";
        if (lower === "settings.html") return "Settings";
        return "Overview";
    }

    async function detectRole() {
        const container = document.getElementById("navbar-container") || document.getElementById("app-navbar");
        const explicit = document.body?.dataset.role || container?.dataset.role;
        if (explicit === "employer" || explicit === "recruiter") return "employer";
        if (explicit === "job_seeker" || explicit === "seeker") return "job_seeker";

        const filename = (window.location.pathname.split("/").pop() || "").toLowerCase();
        if (filename.startsWith("employer_") || filename.startsWith("employer-")) {
            sessionStorage.setItem("careerconnect_role", "employer");
            return "employer";
        }

        if (filename && filename !== "settings.html") {
            sessionStorage.setItem("careerconnect_role", "job_seeker");
            return "job_seeker";
        }

        // For settings.html, check cache first, then API
        const cached = sessionStorage.getItem("careerconnect_role");
        if (cached === "employer" || cached === "job_seeker") {
            return cached;
        }

        try {
            const res = await fetch("/api/profile");
            if (res.ok) {
                const profile = await res.json();
                if (profile.role) {
                    sessionStorage.setItem("careerconnect_role", profile.role);
                    return profile.role;
                }
            }
        } catch (_) {}

        return "job_seeker";
    }

    function renderSeekerLinkItem(link, activeTarget) {
        const isActive = link.href.toLowerCase() === activeTarget.toLowerCase();
        const activeClass = isActive ? " active" : "";
        const ariaCurrent = isActive ? ' aria-current="page"' : "";
        const idAttr = link.id ? ` id="${link.id}"` : "";

        return `
            <li>
                <a href="${link.href}" class="sidebar-link${activeClass}" aria-label="${link.label}"${ariaCurrent}${idAttr}>
                    <i class="bi bi-${link.icon}"></i>
                    <span>${link.label}</span>
                </a>
            </li>`;
    }

    function renderSeekerSidebarHtml(activeTarget) {
        const workspaceHtml = JOB_SEEKER_WORKSPACE_LINKS.map(link => renderSeekerLinkItem(link, activeTarget)).join("");
        const personalHtml = JOB_SEEKER_PERSONAL_LINKS.map(link => renderSeekerLinkItem(link, activeTarget)).join("");
        const cachedName = sessionStorage.getItem("careerconnect_name") || "Your account";
        const cachedInitials = sessionStorage.getItem("careerconnect_initials") || "JS";

        return `
        <aside id="main-nav" class="seeker-sidebar" aria-label="Main navigation">
            <div class="sidebar-brand">
                <a href="jobs.html" class="sidebar-brand-link" aria-label="Go to jobs">
                    <img class="sidebar-logo-img" src="images/careerconnect-logo.png" alt="CareerConnect">
                    <img class="sidebar-logo-icon" src="images/tab-logo.png" alt="">
                </a>
            </div>

            <nav class="sidebar-nav">
                <div class="sidebar-group">
                    <p class="sidebar-label">WORKSPACE</p>
                    <ul class="sidebar-links" id="nav-links" data-navbar-managed="true">
                        ${workspaceHtml}
                    </ul>
                </div>

                <div class="sidebar-group">
                    <p class="sidebar-label">PERSONAL</p>
                    <ul class="sidebar-links">
                        ${personalHtml}
                    </ul>
                </div>
            </nav>

            <div class="sidebar-footer">
                <a href="Profile.html" class="sidebar-account" aria-label="Go to your profile">
                    <span id="sidebar-avatar" class="seeker-avatar-circle"></span>
                    <span class="account-meta">
                        <strong id="sidebar-account-name"></strong>
                        <span>Job seeker</span>
                    </span>
                </a>
            </div>
        </aside>
        `.trim();
    }

    function renderSeekerTopbarHtml(currentFile) {
        const pageTitle = getPageTitle(currentFile);
        const parentBreadcrumb = currentFile.toLowerCase() === "job.html"
            ? '<a href="jobs.html">Jobs</a><span class="seeker-breadcrumb-sep" aria-hidden="true">/</span>'
            : "";
        return `
        <header class="top-header seeker-topbar">
            <div class="seeker-topbar-left">
                <button id="hamburger" class="seeker-hamburger-btn" type="button" aria-label="Toggle navigation" aria-expanded="false" aria-controls="main-nav">
                </button>
                <nav class="seeker-breadcrumb" aria-label="Breadcrumb">
                    <span>My workspace</span>
                    <span class="seeker-breadcrumb-sep" aria-hidden="true">/</span>
                    ${parentBreadcrumb}
                    <strong>${pageTitle}</strong>
                </nav>
            </div>
            <a href="Profile.html" id="header-avatar" class="seeker-avatar-circle seeker-header-avatar" title="My profile" aria-label="My profile"></a>
        </header>
        `.trim();
    }

    function renderEmployerSidebarHtml(activeTarget) {
        const workspaceLinks = [
            { label: "Dashboard", href: "Employer_Dashboard.html", icon: "house" },
            { label: "Post a Job", href: "employer-post-job.html", icon: "plus-circle" },
            { label: "Applicants", href: "employer-applicants.html", icon: "people" }
        ];
        const personalLinks = [
            { label: "My Profile", href: "Employer_Profile.html", icon: "person" },
            { label: "Settings", href: "settings.html", icon: "gear" },
            { label: "Logout", href: "#", icon: "box-arrow-right", id: "logout-link" }
        ];
        const cachedName = sessionStorage.getItem("careerconnect_name") || "Your account";
        const cachedInitials = sessionStorage.getItem("careerconnect_initials") || "RC";
        const escapeMarkup = value => String(value).replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]);
        const safeName = escapeMarkup(cachedName);
        const safeInitials = escapeMarkup(cachedInitials);

        const renderLinks = links => links.map(link => {
            const isActive = link.href.toLowerCase() === activeTarget.toLowerCase();
            const activeClass = isActive ? " active" : "";
            const ariaCurrent = isActive ? ' aria-current="page"' : "";
            const idAttr = link.id ? ` id="${link.id}"` : "";
            return `<li><a href="${link.href}" class="sidebar-link${activeClass}" aria-label="${link.label}"${ariaCurrent}${idAttr}><i class="bi bi-${link.icon}"></i><span>${link.label}</span></a></li>`;
        }).join("");

        return `
        <aside id="main-nav" class="seeker-sidebar" aria-label="Main navigation">
            <div class="sidebar-brand">
                <a href="Employer_Dashboard.html" class="sidebar-brand-link" aria-label="Go to recruiter dashboard">
                    <img class="sidebar-logo-img" src="images/careerconnect-logo.png" alt="CareerConnect">
                    <img class="sidebar-logo-icon" src="images/tab-logo.png" alt="">
                </a>
            </div>
            <nav class="sidebar-nav">
                <div class="sidebar-group">
                    <p class="sidebar-label">WORKSPACE</p>
                    <ul class="sidebar-links" id="nav-links" data-navbar-managed="true">${renderLinks(workspaceLinks)}</ul>
                </div>
                <div class="sidebar-group">
                    <p class="sidebar-label">PERSONAL</p>
                    <ul class="sidebar-links">${renderLinks(personalLinks)}</ul>
                </div>
            </nav>
            <div class="sidebar-footer">
                <a href="Employer_Profile.html" class="sidebar-account" aria-label="Go to your recruiter profile">
                    <span id="sidebar-avatar" class="seeker-avatar-circle">${safeInitials}</span>
                    <span class="account-meta"><strong id="sidebar-account-name">${safeName}</strong><span>Recruiter</span></span>
                </a>
            </div>
        </aside>`.trim();
    }

    function renderEmployerTopbarHtml(currentFile) {
        const pageTitle = getPageTitle(currentFile);
        return `
        <header class="top-header seeker-topbar">
            <div class="seeker-topbar-left">
                <button id="hamburger" class="seeker-hamburger-btn" type="button" aria-label="Toggle navigation" aria-expanded="false" aria-controls="main-nav"></button>
                <nav class="seeker-breadcrumb" aria-label="Breadcrumb"><span>My workspace</span><span class="seeker-breadcrumb-sep" aria-hidden="true">/</span><strong>${pageTitle}</strong></nav>
            </div>
            <a href="Employer_Profile.html" id="header-avatar" class="seeker-avatar-circle seeker-header-avatar" title="My profile" aria-label="My profile"></a>
        </header>`.trim();
    }

    function renderEmployerNavbarHtml() {
        const currentFile = window.location.pathname.split("/").pop() || "index.html";
        const activeTarget = getActiveHref(currentFile);

        const linksHtml = EMPLOYER_LINKS.map(link => {
            const isActive = link.href.toLowerCase() === activeTarget.toLowerCase();
            const activeClass = isActive ? ' class="active"' : "";
            const idAttr = link.id ? ` id="${link.id}"` : "";

            return `
                <li>
                    <a href="${link.href}"${activeClass}${idAttr}>
                        <i class="bi bi-${link.icon}"></i>
                        <span>${link.label}</span>
                    </a>
                </li>`;
        }).join("");

        return `
        <header class="top-header">
            <button id="hamburger" class="hamburger" aria-label="Toggle navigation" aria-expanded="false" aria-controls="main-nav">
                <span></span>
                <span></span>
                <span></span>
            </button>
            <a class="brand-link" href="Employer_Dashboard.html" aria-label="Go to dashboard">
                <img class="header-logo" src="images/careerconnect-logo.png" alt="CareerConnect">
            </a>
        </header>

        <nav id="main-nav" class="navbar" aria-label="Main navigation">
            <ul class="nav-links" id="nav-links" data-navbar-managed="true">
                ${linksHtml}
            </ul>
        </nav>
        `.trim();
    }

    function applySeekerAccountInfo(name, initials) {
        const accountNameEl = document.getElementById("sidebar-account-name");
        if (accountNameEl) accountNameEl.textContent = name || "Your account";

        ["sidebar-avatar", "header-avatar"].forEach(id => {
            const avatar = document.getElementById(id);
            if (avatar) avatar.textContent = initials || "JS";
        });
    }

    async function hydrateSeekerAccount() {
        const cachedName = sessionStorage.getItem("careerconnect_name") || "Your account";
        const cachedInitials = sessionStorage.getItem("careerconnect_initials") || "JS";
        const profileLink = document.body.classList.contains("recruiter-shell")
            ? "Employer_Profile.html"
            : "Profile.html";
        applySeekerAccountInfo(cachedName, cachedInitials);

        try {
            const res = await fetch("/api/profile");
            if (!res.ok) return;
            const profile = await res.json();
            if (!profile || !["job_seeker", "employer"].includes(profile.role)) return;

            const first = typeof profile.first_name === "string"
                ? profile.first_name.trim()
                : (typeof profile.contact_name === "string" ? profile.contact_name.trim() : "");
            const last = typeof profile.last_name === "string" ? profile.last_name.trim() : "";
            const fullName = [first, last].filter(Boolean).join(" ")
                || profile.company_name
                || "Your account";
            const initials = fullName.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()
                || (profile.role === "employer" ? "RC" : "JS");

            sessionStorage.setItem("careerconnect_name", fullName);
            sessionStorage.setItem("careerconnect_initials", initials);
            applySeekerAccountInfo(fullName, initials);
            const account = document.querySelector(".sidebar-account");
            if (account) {
                account.href = profileLink;
                account.setAttribute("aria-label", profile.role === "employer"
                    ? "Go to your recruiter profile"
                    : "Go to your profile");
            }
            const avatar = document.getElementById("header-avatar");
            if (avatar) avatar.href = profileLink;
        } catch (_) {}
    }

    const sidebarPreference = "careerconnect_sidebar_collapsed";
    const sidebarToggleIcon = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
            <rect x="3" y="4" width="18" height="16" rx="2"/>
            <path d="M9 4v16"/>
            <path class="sidebar-collapse-icon" d="m16 9-3 3 3 3"/>
            <path class="sidebar-expand-icon" d="m13 9 3 3-3 3"/>
        </svg>`;

    function setSidebarCollapsed(collapsed) {
        const toggle = document.getElementById("hamburger");
        const label = collapsed ? "Expand sidebar" : "Collapse sidebar";
        document.body.classList.toggle("nav-collapsed", collapsed);
        toggle?.setAttribute("aria-expanded", String(!collapsed));
        toggle?.setAttribute("aria-label", label);
        toggle?.setAttribute("title", label);
        document.getElementById("sidebar-tooltip")?.setAttribute("hidden", "");
    }

    function initSidebarState() {
        const toggle = document.getElementById("hamburger");
        if (toggle) toggle.innerHTML = sidebarToggleIcon;

        let collapsed = false;
        try {
            collapsed = localStorage.getItem(sidebarPreference) === "true";
        } catch (_) {}
        setSidebarCollapsed(collapsed);

        const sidebar = document.getElementById("main-nav");
        const tooltip = document.createElement("span");
        tooltip.id = "sidebar-tooltip";
        tooltip.className = "sidebar-tooltip";
        tooltip.hidden = true;
        tooltip.setAttribute("aria-hidden", "true");
        document.body.append(tooltip);

        function showTooltip(event) {
            const link = event.target.closest(".sidebar-link");
            if (!link || !document.body.classList.contains("nav-collapsed")) return;
            const rect = link.getBoundingClientRect();
            tooltip.textContent = link.getAttribute("aria-label");
            tooltip.style.top = `${rect.top + rect.height / 2}px`;
            tooltip.hidden = false;
        }

        function hideTooltip(event) {
            const link = event.target.closest(".sidebar-link");
            if (link && !link.contains(event.relatedTarget)) tooltip.hidden = true;
        }

        sidebar.addEventListener("pointerover", showTooltip);
        sidebar.addEventListener("focusin", showTooltip);
        sidebar.addEventListener("pointerout", hideTooltip);
        sidebar.addEventListener("focusout", hideTooltip);
        sidebar.addEventListener("scroll", () => { tooltip.hidden = true; }, true);
        sidebar.addEventListener("keydown", event => {
            if (event.key === "Escape") tooltip.hidden = true;
        });
    }

    async function initNavbar() {
        const container = document.getElementById("navbar-container") || document.getElementById("app-navbar");
        const hasTopHeader = Boolean(document.querySelector(".top-header"));
        if (!container && hasTopHeader) {
            return;
        }

        const role = await detectRole();

        if (role === "job_seeker") {
            const currentFile = window.location.pathname.split("/").pop() || "index.html";
            const activeTarget = getActiveHref(currentFile);
            document.body.classList.add("seeker-shell");

            const sidebarHtml = renderSeekerSidebarHtml(activeTarget);
            const html = hasTopHeader
                ? sidebarHtml
                : `${sidebarHtml}\n${renderSeekerTopbarHtml(currentFile)}`;

            if (container) {
                container.outerHTML = html;
            } else {
                document.body.insertAdjacentHTML("afterbegin", html);
            }

            initSidebarState();
            hydrateSeekerAccount();
            return;
        }

        const currentFile = window.location.pathname.split("/").pop() || "index.html";
        const activeTarget = getActiveHref(currentFile);
        document.body.classList.add("seeker-shell", "recruiter-shell");
        const sidebarHtml = renderEmployerSidebarHtml(activeTarget);
        const html = hasTopHeader
            ? sidebarHtml
            : `${sidebarHtml}\n${renderEmployerTopbarHtml(currentFile)}`;
        if (container) {
            container.outerHTML = html;
        } else {
            document.body.insertAdjacentHTML("afterbegin", html);
        }
        hydrateSeekerAccount();

        initSidebarState();
    }

    // Intercept clicks on hamburger and logout across the application
    document.addEventListener("click", async (e) => {
        const hamburger = e.target.closest("#hamburger");
        if (hamburger) {
            e.preventDefault();
            e.stopImmediatePropagation();
            const collapsed = !document.body.classList.contains("nav-collapsed");
            setSidebarCollapsed(collapsed);
            if (document.body.classList.contains("seeker-shell")) {
                try {
                    localStorage.setItem(sidebarPreference, String(collapsed));
                } catch (_) {}
            }
            return;
        }

        const logoutLink = e.target.closest("#logout-link");
        if (logoutLink) {
            e.preventDefault();
            e.stopImmediatePropagation();
            try {
                const res = await fetch("/api/logout", { method: "POST" });
                if (res.ok) {
                    alert("You have been logged out.");
                }
            } catch (err) {
                console.error("Logout error:", err);
            } finally {
                sessionStorage.removeItem("careerconnect_role");
                sessionStorage.removeItem("careerconnect_name");
                sessionStorage.removeItem("careerconnect_initials");
                window.location.href = "login.html";
            }
        }
    }, true);

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initNavbar);
    } else {
        initNavbar();
    }
})();

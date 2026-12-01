// Job Seeker Dashboard. Reads existing API data without modifying backend or database behavior.
const seekerElement = id => document.getElementById(id);
const seekerCountIds = ['total', 'applied', 'under-review', 'interview', 'offered', 'rejected'];
const SVG_NS = 'http://www.w3.org/2000/svg';
const DONUT_RADIUS = 44;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

let seekerVerified = false;
let accountLoading = false;
let applicationsLoading = false;
let loadedApplications = [];

function seekerMessage(id, text) {
    const element = seekerElement(id);
    if (!element) return;
    element.textContent = text;
    element.hidden = !text;
}

function setElementValue(id, value, state) {
    const el = seekerElement(id);
    if (!el) return;
    el.textContent = String(value);
    if (state) {
        el.dataset.state = state;
    } else {
        delete el.dataset.state;
    }
}

function setSeekerCounts(value) {
    const isUnavailable = value === 'Unavailable';
    const state = isUnavailable ? 'unavailable' : '';
    const displayValue = value === 'Loading...' ? '...' : value;

    seekerCountIds.forEach(id => {
        setElementValue('count-' + id, displayValue, state);
    });
    setElementValue('count-in-progress', displayValue, state);
    setElementValue('legend-offered', displayValue, state);
    setElementValue('legend-rejected', displayValue, state);
    setElementValue('donut-total', isUnavailable || value === 'Loading...' ? '—' : value);

    if (isUnavailable || value === 'Loading...') {
        renderStatusDonut({}, 0);
    }
}

function formatShortWeekStart(weekStartIso) {
    if (!weekStartIso || typeof weekStartIso !== 'string') return '';
    const parts = weekStartIso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return weekStartIso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[parts[1] - 1] + ' ' + parts[2];
}

function renderStatusDonut(statusCounts, total) {
    const group = seekerElement('status-donut-segments');
    if (!group) return;
    group.replaceChildren();

    if (!total || total <= 0) {
        return;
    }

    const segments = [
        { key: 'Applied', color: '#7c3aed' },
        { key: 'Under Review', color: '#cbd5e1' },
        { key: 'Interview', color: '#60a5fa' },
        { key: 'Offered', color: '#34d399' },
        { key: 'Rejected', color: '#e58ea0' }
    ];

    const activeSegments = segments.filter(seg => (statusCounts[seg.key] || 0) > 0);
    const segmentGap = activeSegments.length > 1 ? 3.5 : 0;
    let offset = 0;

    activeSegments.forEach(seg => {
        const count = statusCounts[seg.key] || 0;
        const arcLength = (count / total) * DONUT_CIRCUMFERENCE;
        const drawLength = Math.max(0, arcLength - segmentGap);

        const circle = document.createElementNS(SVG_NS, 'circle');
        circle.setAttribute('cx', '60');
        circle.setAttribute('cy', '60');
        circle.setAttribute('r', String(DONUT_RADIUS));
        circle.setAttribute('fill', 'none');
        circle.setAttribute('stroke', seg.color);
        circle.setAttribute('stroke-width', '14');
        circle.setAttribute('stroke-linecap', 'butt');
        circle.setAttribute('stroke-dasharray', `${drawLength.toFixed(2)} ${(DONUT_CIRCUMFERENCE - drawLength).toFixed(2)}`);
        circle.setAttribute('stroke-dashoffset', String(-offset));
        group.appendChild(circle);

        offset += arcLength;
    });
}

// Use textContent for all server values, so a title or company name cannot become HTML.
function renderSeekerApplication(application) {
    const card = document.createElement('article');
    card.className = 'recent-app-row';

    const primary = document.createElement('div');
    primary.className = 'recent-app-primary';
    const heading = document.createElement('h3');
    heading.textContent = application.title || 'Job title unavailable';
    const sub = document.createElement('p');
    sub.className = 'recent-app-sub';
    sub.textContent = (application.company_name || 'Company not listed') + ' · ' + (application.location || 'Location not listed');
    primary.append(heading, sub);

    const meta = document.createElement('div');
    meta.className = 'recent-app-meta';
    const appliedLine = document.createElement('span');
    appliedLine.textContent = 'Applied ' + (formatDate(application.applied_at) || 'Date unavailable');
    meta.append(appliedLine);

    if (application.recruiter_name) {
        const recruiterLine = document.createElement('span');
        recruiterLine.textContent = 'Recruiter: ' + application.recruiter_name;
        meta.append(recruiterLine);
    }

    const resumeLine = document.createElement('span');
    resumeLine.textContent = application.has_submitted_resume
        ? 'Resume: ' + (application.submitted_resume_original_name || 'Submitted resume')
        : 'No resume submitted';
    meta.append(resumeLine);

    const actions = document.createElement('div');
    actions.className = 'recent-app-actions';

    const statusText = application.status || 'Unavailable';
    const statusPill = document.createElement('span');
    statusPill.className = 'status-pill ' + statusClass(statusText);
    statusPill.textContent = statusText;
    actions.append(statusPill);

    if (application.id) {
        const detailsLink = document.createElement('a');
        detailsLink.className = 'details-link';
        detailsLink.href = 'application.html?id=' + encodeURIComponent(application.id);
        detailsLink.textContent = 'View details';
        actions.append(detailsLink);
    }

    card.append(primary, meta, actions);
    seekerElement('recent-applications').append(card);
}

function renderRecentApplicationsList() {
    const listEl = seekerElement('recent-applications');
    listEl.replaceChildren();

    if (loadedApplications.length === 0) {
        return;
    }

    const unknownStatus = loadedApplications.some(item => !APPLICATION_STATUSES.includes(item.status));
    seekerMessage(
        'applications-message',
        unknownStatus ? 'Some applications have a status outside the categories above; they are included in the total.' : ''
    );
    loadedApplications.slice(0, 5).forEach(renderSeekerApplication);
}

function renderWeeklyAnalytics(analytics) {
    const message = seekerElement('weekly-message');
    const list = seekerElement('weekly-counts');
    const older = seekerElement('weekly-older');
    list.replaceChildren();

    const definitionText = analytics.weekDefinition || seekerElement('weekly-definition').textContent;
    seekerElement('weekly-definition').textContent = definitionText;
    const infoBadge = seekerElement('weekly-info-badge');
    if (infoBadge) {
        infoBadge.title = definitionText;
    }

    if (!analytics.total) {
        message.hidden = false;
        message.textContent = 'You have not applied to any jobs yet. Weekly counts stay at zero until you apply.';
    } else {
        message.textContent = '';
        message.hidden = true;
    }

    const maxCount = analytics.weeks.reduce((max, week) => Math.max(max, Number(week.count) || 0), 0);

    analytics.weeks.forEach(week => {
        const countValue = Number(week.count) || 0;
        const item = document.createElement('li');
        item.className = 'week-bar-item';
        item.title = week.label + ': ' + countValue + ' application' + (countValue === 1 ? '' : 's');
        item.setAttribute('aria-label', week.label + ', ' + countValue + ' application' + (countValue === 1 ? '' : 's'));

        const track = document.createElement('div');
        track.className = 'week-bar-track';

        const countBadge = document.createElement('span');
        countBadge.className = 'week-bar-count' + (countValue === 0 ? ' is-zero' : '');
        countBadge.textContent = String(countValue);

        const bar = document.createElement('div');
        bar.className = 'week-bar-fill';
        if (countValue > 0 && maxCount > 0) {
            const pct = Math.max(16, Math.round((countValue / maxCount) * 100));
            bar.style.height = pct + '%';
            bar.classList.add(countValue === maxCount ? 'is-peak' : 'is-active');
        } else {
            bar.style.height = '5px';
        }

        const label = document.createElement('span');
        label.className = 'week-bar-label';
        label.textContent = formatShortWeekStart(week.weekStart);

        track.append(countBadge, bar);
        item.append(track, label);
        list.append(item);
    });

    if (analytics.applicationsOutsideWeekRange > 0) {
        older.hidden = false;
        older.textContent = analytics.applicationsOutsideWeekRange + ' application(s) were submitted outside this 8-week window. They still count in the totals above.';
    } else {
        older.textContent = '';
        older.hidden = true;
    }
}

async function loadWeeklyAnalytics() {
    if (!seekerVerified) return;
    const message = seekerElement('weekly-message');
    const older = seekerElement('weekly-older');
    seekerElement('weekly-counts').replaceChildren();
    older.hidden = true;
    message.hidden = false;
    message.textContent = 'Loading weekly applications...';
    try {
        const response = await fetch('/api/applications/mine/analytics');
        if (response.status === 401 || response.status === 403) {
            seekerVerified = false;
            window.location.href = response.status === 401 ? 'login.html' : 'Employer_Dashboard.html';
            return;
        }
        if (!response.ok) throw new Error('Could not load analytics.');
        const analytics = await response.json();
        if (!analytics || !Array.isArray(analytics.weeks) || typeof analytics.byStatus !== 'object') {
            throw new Error('Unexpected analytics response.');
        }
        renderWeeklyAnalytics(analytics);
    } catch (error) {
        message.hidden = false;
        message.textContent = 'Could not load weekly applications. Please try again.';
        console.error('Dashboard analytics:', error);
    }
}

async function loadSeekerApplications() {
    // Avoid overlapping retries and do not fetch private data until the account is verified.
    if (!seekerVerified || applicationsLoading) return;
    applicationsLoading = true;
    const retry = seekerElement('retry-applications');
    retry.hidden = true;
    retry.disabled = true;
    seekerElement('application-section').setAttribute('aria-busy', 'true');
    seekerElement('recent-applications').replaceChildren();
    setSeekerCounts('Loading...');
    seekerMessage('applications-message', 'Loading applications...');
    try {
        const response = await fetch('/api/applications/mine');
        if (response.status === 401 || response.status === 403) {
            seekerVerified = false;
            window.location.href = response.status === 401 ? 'login.html' : 'Employer_Dashboard.html';
            return;
        }
        if (!response.ok) throw new Error('Could not load applications.');
        const applications = await readApiJson(response);
        if (!Array.isArray(applications) || applications.some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
            throw new Error('Unexpected applications response.');
        }

        loadedApplications = applications;
        setSeekerCounts(0);

        const statusCounts = {};
        APPLICATION_STATUSES.forEach(status => {
            const count = applications.filter(item => item.status === status).length;
            statusCounts[status] = count;
            const id = status.toLowerCase().replace(/\s+/g, '-');
            setElementValue('count-' + id, count);
        });

        const inProgressCount =
            (statusCounts['Applied'] || 0) +
            (statusCounts['Under Review'] || 0) +
            (statusCounts['Interview'] || 0);

        setElementValue('count-total', applications.length);
        setElementValue('count-in-progress', inProgressCount);
        setElementValue('legend-offered', statusCounts['Offered'] || 0);
        setElementValue('legend-rejected', statusCounts['Rejected'] || 0);
        setElementValue('donut-total', applications.length);
        renderStatusDonut(statusCounts, applications.length);

        const unknownStatus = applications.some(item => !APPLICATION_STATUSES.includes(item.status));
        seekerMessage('applications-message', applications.length === 0
            ? 'You have not applied to any jobs yet. Find jobs to get started.'
            : unknownStatus ? 'Some applications have a status outside the categories above; they are included in the total.' : '');

        // The existing endpoint sorts applications by applied_at, newest first.
        renderRecentApplicationsList();
    } catch (error) {
        // Missing tables, server failures, and network problems are errors, not zero applications.
        loadedApplications = [];
        setSeekerCounts('Unavailable');
        seekerMessage('applications-message', 'Could not load your applications. Please try again.');
        retry.hidden = false;
        console.error('Dashboard applications:', error);
    } finally {
        applicationsLoading = false;
        retry.disabled = false;
        seekerElement('application-section').setAttribute('aria-busy', 'false');
    }
}

function updateProfileChrome(profile) {
    const first = typeof profile.first_name === 'string' ? profile.first_name.trim() : '';
    const last = typeof profile.last_name === 'string' ? profile.last_name.trim() : '';
    const fullName = [first, last].filter(Boolean).join(' ');
    const initials = [first[0], last[0]].filter(Boolean).join('').toUpperCase() || 'JS';

    const welcomeEl = seekerElement('welcome-message');
    if (welcomeEl) {
        welcomeEl.textContent = first
            ? 'Welcome, ' + first + '. Every application is a step closer to your next chapter.'
            : 'Every application is a step closer to your next chapter.';
    }

    const accountNameEl = seekerElement('sidebar-account-name');
    if (accountNameEl) {
        accountNameEl.textContent = fullName || 'Your account';
    }

    ['sidebar-avatar', 'header-avatar'].forEach(id => {
        const avatar = seekerElement(id);
        if (avatar) avatar.textContent = initials;
    });
}

async function startSeekerDashboard() {
    if (accountLoading) return;
    accountLoading = true;
    seekerVerified = false;
    const retry = seekerElement('retry-account');
    retry.hidden = true;
    retry.disabled = true;
    seekerMessage('account-message', 'Checking your account...');
    try {
        const profile = await requireRole('job_seeker', 'Employer_Dashboard.html');
        if (!profile) return;
        seekerVerified = true;
        seekerMessage('account-message', '');
        updateProfileChrome(profile);
        await Promise.all([loadSeekerApplications(), loadWeeklyAnalytics()]);
    } catch (error) {
        // Show the verification failure rather than bypassing account checks or editing the schema.
        setSeekerCounts('Unavailable');
        seekerMessage('account-message', error.message || 'Could not verify your account. Please try again.');
        seekerMessage('applications-message', 'Account verification is required to load applications.');
        seekerMessage('weekly-message', 'Account verification is required to load analytics.');
        seekerElement('weekly-counts').replaceChildren();
        seekerElement('application-section').setAttribute('aria-busy', 'false');
        retry.hidden = false;
        console.error('Dashboard account:', error);
    } finally {
        accountLoading = false;
        retry.disabled = false;
    }
}

seekerElement('retry-account').addEventListener('click', startSeekerDashboard);
seekerElement('retry-applications').addEventListener('click', () => {
    loadSeekerApplications();
    loadWeeklyAnalytics();
});
startSeekerDashboard();

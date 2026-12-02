const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const publicDir = path.join(__dirname, "..", "public");
let dom;

afterEach(() => dom?.window.close());

function openLandingPage(fetchHandler) {
    dom = new JSDOM(fs.readFileSync(path.join(publicDir, "index.html"), "utf8"), {
        url: "http://localhost/index.html",
        runScripts: "outside-only"
    });
    const { window } = dom;
    window.fetch = jest.fn(fetchHandler);
    window.eval([
        fs.readFileSync(path.join(publicDir, "applications-common.js"), "utf8"),
        fs.readFileSync(path.join(publicDir, "index.js"), "utf8")
    ].join("\n"));
    return window;
}

function response(data, status = 200) {
    return { ok: status >= 200 && status < 300, status, json: async () => data };
}

async function settle() {
    await new Promise(setImmediate);
}

const jobs = [
    {
        id: 8,
        title: "Product Designer",
        company_name: "Aurora Studio",
        location: "Montreal",
        job_type: "Full-time",
        description: "Design thoughtful experiences."
    },
    {
        id: 9,
        title: "Software Engineer",
        company_name: "Northstar",
        location: "Remote",
        job_type: "Contract"
    },
    {
        id: 10,
        title: "People Coordinator",
        company_name: "Good Team",
        location: "Toronto",
        job_type: "Full-time"
    },
    {
        id: 11,
        title: "Researcher",
        company_name: "Another Team",
        location: "Remote",
        job_type: "Part-time"
    }
];

test("public landing page provides public navigation and real open job results", async () => {
    const window = openLandingPage(async url => {
        if (url === "/api/profile") return response({ message: "Not logged in." }, 401);
        if (url === "/api/jobs?q=") return response(jobs);
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    const { document } = window;
    expect(document.title).toContain("CareerConnect");
    expect(document.getElementById("account-link").getAttribute("href")).toBe("login.html");
    expect(document.getElementById("register-link").getAttribute("href")).toBe("register.html");
    expect(document.getElementById("register-link").hidden).toBe(false);
    expect(document.querySelector('.public-nav-link[href="#job-search"]')).not.toBeNull();
    expect(document.querySelector('.hero-actions a[href="#job-search"]').textContent).toContain("Explore Jobs");
    expect(document.querySelectorAll(".landing-job-card")).toHaveLength(3);
    expect(document.querySelector(".landing-job-card h3").textContent).toBe("Product Designer");
    expect(document.querySelector(".landing-job-card").getAttribute("href")).toBe("job.html?id=8");
    expect(document.getElementById("results-count").textContent)
        .toBe("Showing 3 of 4 open opportunities");
    expect(document.getElementById("load-more-jobs").hidden).toBe(false);
    document.getElementById("load-more-jobs").click();
    expect(document.querySelectorAll(".landing-job-card")).toHaveLength(4);
    expect(document.getElementById("results-count").textContent).toBe("4 open opportunities");
    expect(document.getElementById("load-more-jobs").hidden).toBe(true);
    expect(document.getElementById("jobs-message").textContent).toBe("");
});

test("search sends the existing q parameter and presents matching job detail links", async () => {
    const window = openLandingPage(async url => {
        if (url === "/api/profile") return response({ message: "Not logged in." }, 401);
        if (url === "/api/jobs?q=") return response(jobs);
        if (url === "/api/jobs?q=designer%20remote") return response([{
            id: 21,
            title: "Remote Designer",
            company_name: "Northstar",
            location: "Remote",
            job_type: "Full-time"
        }]);
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    window.document.getElementById("search-input").value = "designer remote";
    window.document.getElementById("search-form").dispatchEvent(
        new window.SubmitEvent("submit", { bubbles: true, cancelable: true })
    );
    await settle();

    expect(window.fetch).toHaveBeenCalledWith("/api/jobs?q=designer%20remote");
    expect(window.document.getElementById("results-title").textContent).toBe("Search results");
    expect(window.document.querySelector(".landing-job-card h3").textContent).toBe("Remote Designer");
    expect(window.document.querySelector(".landing-job-card").getAttribute("href")).toBe("job.html?id=21");
});

test("job search provides empty and retryable error states", async () => {
    let shouldFail = true;
    const window = openLandingPage(async url => {
        if (url === "/api/profile") return response({ message: "Not logged in." }, 401);
        if (url === "/api/jobs?q=") {
            if (shouldFail) throw new Error("Connection failed");
            return response([]);
        }
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    expect(window.document.getElementById("jobs-message").textContent)
        .toBe("Connection failed");
    expect(window.document.getElementById("retry-jobs").hidden).toBe(false);

    shouldFail = false;
    window.document.getElementById("retry-jobs").click();
    await settle();
    expect(window.document.getElementById("jobs-message").textContent)
        .toContain("There are no open opportunities");
    expect(window.document.getElementById("retry-jobs").hidden).toBe(true);
});

test.each([
    ["job_seeker", "Profile.html"],
    ["employer", "Employer_Profile.html"]
])("authenticated %s sees their profile link without public dashboard navigation", async (role, profileHref) => {
    const window = openLandingPage(async url => {
        if (url === "/api/profile") return response({ role });
        if (url === "/api/jobs?q=") return response([]);
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    expect(window.document.getElementById("account-link").textContent).toBe("My Profile");
    expect(window.document.getElementById("account-link").getAttribute("href")).toBe(profileHref);
    expect(window.document.getElementById("register-link").hidden).toBe(true);
    expect(window.document.getElementById("public-nav").querySelectorAll('a[href*="Dashboard"]').length).toBe(0);
});

test("mobile navigation opens, closes on anchor selection, and key links retain their routes", async () => {
    const window = openLandingPage(async url => {
        if (url === "/api/profile") return response({ message: "Not logged in." }, 401);
        if (url === "/api/jobs?q=") return response([]);
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    const toggle = window.document.getElementById("mobile-nav-toggle");
    toggle.click();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(window.document.getElementById("public-nav").classList.contains("is-open")).toBe(true);
    window.document.querySelector('.public-nav a[href="#job-search"]').click();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(window.document.getElementById("public-nav").classList.contains("is-open")).toBe(false);
    expect(window.document.querySelector('.nav-actions a[href="login.html"]')).not.toBeNull();
    expect(window.document.querySelector('.nav-actions a[href="register.html"]')).not.toBeNull();
    expect(window.document.querySelector('.audience-card.recruiter-card a[href="register.html"]')).not.toBeNull();
    expect(window.document.querySelector('.footer-links a[href="index.html"]')).not.toBeNull();
});

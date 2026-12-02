const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const publicDir = path.join(__dirname, "..", "public");
let dom;

afterEach(() => dom?.window.close());

test("recruiter dashboard renders live job and application activity with statuses", async () => {
    dom = new JSDOM(fs.readFileSync(path.join(publicDir, "Employer_Dashboard.html"), "utf8"), {
        url: "http://localhost/Employer_Dashboard.html",
        runScripts: "outside-only"
    });
    const jobs = [
        {
            id: 7, title: "Designer", location: "Montreal", job_type: "Full-time",
            created_at: "2026-11-18T12:00:00Z", status: "open", deadline_at: null
        },
        {
            id: 8, title: "Engineer", location: "Remote", job_type: "Contract",
            created_at: "2026-11-17T12:00:00Z", status: "archived", archived_at: "2026-11-20"
        }
    ];
    dom.window.fetch = jest.fn(async url => {
        if (url === "/api/profile") return { ok: true, status: 200, json: async () => ({ role: "employer" }) };
        if (url === "/api/employer/jobs") return { ok: true, status: 200, json: async () => jobs };
        if (url === "/api/employer/applications") {
            return {
                ok: true,
                status: 200,
                json: async () => [{
                    id: 1, job_id: 7, first_name: "Alex", last_name: "Morgan",
                    job_title: "Designer", status: "Interview", applied_at: "2026-11-19T12:00:00Z"
                }]
            };
        }
        throw new Error(`Unexpected request: ${url}`);
    });
    dom.window.eval([
        fs.readFileSync(path.join(publicDir, "posting-deadlines.js"), "utf8"),
        fs.readFileSync(path.join(publicDir, "Employer_Dashboard.js"), "utf8")
    ].join("\n"));
    await new Promise(setImmediate);

    const { document } = dom.window;
    expect(document.getElementById("total-jobs").textContent).toBe("2");
    expect(document.getElementById("active-jobs").textContent).toBe("1");
    expect(document.getElementById("archived-jobs").textContent).toBe("1");
    expect(document.getElementById("total-applications").textContent).toBe("1");
    expect(document.querySelector("#recent-jobs .dashboard-status-badge.is-active").textContent).toBe("Active");
    expect(document.querySelector("#recent-jobs a").getAttribute("href")).toBe("employer-applicants.html?job_id=7");
    expect(document.querySelector("#recent-applications .dashboard-status-badge.status-interview").textContent).toBe("Interview");
});

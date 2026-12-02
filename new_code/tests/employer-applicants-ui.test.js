const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const publicDir = path.join(__dirname, "..", "public");
const applications = [
    {
        id: 1, job_id: 7, job_title: "Designer", first_name: "Alex", last_name: "Morgan",
        email: "alex@example.com", status: "Under Review", applied_at: "2026-11-18T12:00:00Z",
        phone: "555-0101", cover_note: "I enjoy building accessible products.",
        has_submitted_resume: true, has_additional_document: true, additional_document_name: "cover-letter.pdf"
    },
    {
        id: 2, job_id: 8, job_title: "Engineer", first_name: "Alex", last_name: "Rivera",
        email: "alex.rivera@example.com", status: "Offered", applied_at: "2026-11-19T12:00:00Z"
    },
    {
        id: 3, job_id: 7, job_title: "Designer", first_name: "Sam", last_name: "Lee",
        email: "sam@example.com", status: "Applied", applied_at: "2026-11-17T12:00:00Z"
    }
];

let dom;
let fetchMock;

async function openApplicantsPage(url = "http://localhost/employer-applicants.html?job_id=7") {
    dom = new JSDOM(fs.readFileSync(path.join(publicDir, "employer-applicants.html"), "utf8"), {
        url,
        runScripts: "outside-only"
    });
    const { window } = dom;
    fetchMock = jest.fn(async (requestUrl) => {
        if (requestUrl === "/api/profile") {
            return {
                ok: true,
                status: 200,
                headers: { get: () => "application/json" },
                json: async () => ({ role: "employer" })
            };
        }
        if (requestUrl === "/api/employer/applications") {
            return { ok: true, status: 200, json: async () => structuredClone(applications) };
        }
        if (requestUrl.startsWith("/api/employer/applications/")) {
            return { ok: true, status: 200, json: async () => ({ application: { status: "Interview" } }) };
        }
        throw new Error(`Unexpected request: ${requestUrl}`);
    });
    window.fetch = fetchMock;
    window.eval([
        fs.readFileSync(path.join(publicDir, "applications-common.js"), "utf8"),
        fs.readFileSync(path.join(publicDir, "employer-applicants.js"), "utf8")
    ].join("\n"));
    await new Promise(setImmediate);
    return window.document;
}

afterEach(() => dom?.window.close());

test("applicant filters combine locally and retain the job_id filter", async () => {
    const document = await openApplicantsPage();
    expect(document.getElementById("job-filter").value).toBe("7");
    expect(document.getElementById("stat-total").textContent).toBe("3");
    expect(document.querySelectorAll("#applicants-table-body tr")).toHaveLength(2);

    document.getElementById("status-filter").value = "Under Review";
    document.getElementById("status-filter").dispatchEvent(new dom.window.Event("change"));
    document.getElementById("applicant-search").value = "Alex";
    document.getElementById("applicant-search").dispatchEvent(new dom.window.Event("input"));
    expect(document.querySelectorAll("#applicants-table-body tr")).toHaveLength(1);

    document.getElementById("job-filter").value = "8";
    document.getElementById("job-filter").dispatchEvent(new dom.window.Event("change"));
    expect(document.querySelectorAll("#applicants-table-body tr")).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("applicant detail drawer exposes documents and updates the statistics after saving", async () => {
    const document = await openApplicantsPage("http://localhost/employer-applicants.html");
    document.querySelector('.view-applicant-button[data-applicant-id="1"]').click();
    const drawer = document.getElementById("applicant-drawer");
    expect(drawer.hidden).toBe(false);
    expect(document.getElementById("drawer-content").textContent).toContain("View submitted resume");
    expect(document.getElementById("drawer-content").textContent).toContain("View additional document");

    document.getElementById("drawer-status").value = "Interview";
    document.getElementById("drawer-save-status").click();
    await new Promise(setImmediate);

    expect(fetchMock).toHaveBeenCalledWith("/api/employer/applications/1", expect.objectContaining({
        method: "PUT",
        body: JSON.stringify({ status: "Interview" })
    }));
    expect(document.getElementById("stat-review").textContent).toBe("0");
    expect(document.getElementById("stat-interview").textContent).toBe("1");
    expect(drawer.hidden).toBe(false);
});
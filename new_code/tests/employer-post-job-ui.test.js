const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const publicDir = path.join(__dirname, "..", "public");
let dom;

async function openPostJobPage() {
    let jobs = [];
    dom = new JSDOM(fs.readFileSync(path.join(publicDir, "employer-post-job.html"), "utf8"), {
        url: "http://localhost/employer-post-job.html",
        runScripts: "outside-only"
    });
    const { window } = dom;
    window.requireRole = jest.fn(async () => ({ role: "employer" }));
    window.escapeHtml = value => String(value ?? "");
    window.deadlineLabel = value => value ? "Deadline " + value : "No deadline";
    window.deadlineInputValue = value => value ? String(value).slice(0, 10) : "";
    window.confirm = jest.fn(() => true);
    window.fetch = jest.fn(async (url, options = {}) => {
        if (url === "/api/employer/jobs") {
            return { ok: true, status: 200, json: async () => structuredClone(jobs) };
        }
        if (url === "/api/jobs" && options.method === "POST") {
            jobs = [{ id: 7, ...JSON.parse(options.body), job_type: JSON.parse(options.body).job_type }];
            return { ok: true, status: 201, json: async () => ({ id: 7 }) };
        }
        if (url === "/api/jobs/7" && options.method === "PUT") {
            jobs = [{ ...jobs[0], ...JSON.parse(options.body) }];
            return { ok: true, status: 200, json: async () => ({}) };
        }
        throw new Error(`Unexpected request: ${url}`);
    });
    window.eval(fs.readFileSync(path.join(publicDir, "employer-post-job.js"), "utf8"));
    await new Promise(setImmediate);
    return window.document;
}

afterEach(() => dom?.window.close());

function fillJob(document, title) {
    document.getElementById("title").value = title;
    document.getElementById("company").value = "Aurora";
    document.getElementById("location").value = "Montreal";
    document.getElementById("category").value = "Design";
    document.getElementById("job-type").value = "Full-time";
    document.getElementById("description").value = "Build thoughtful experiences.";
}

test("publishing and editing keep the existing API payload and optional deadline", async () => {
    const document = await openPostJobPage();
    fillJob(document, "Product Designer");
    document.getElementById("post-job-form").dispatchEvent(new dom.window.SubmitEvent("submit", {
        bubbles: true,
        cancelable: true
    }));
    await new Promise(setImmediate);

    expect(dom.window.fetch).toHaveBeenCalledWith("/api/jobs", expect.objectContaining({ method: "POST" }));
    const createPayload = JSON.parse(dom.window.fetch.mock.calls.find(([url]) => url === "/api/jobs")[1].body);
    expect(createPayload).toMatchObject({ title: "Product Designer", job_type: "Full-time", application_deadline: "" });
    expect(document.querySelector(".employer-job-card h3").textContent).toBe("Product Designer");

    document.querySelector(".edit-posting").click();
    expect(document.getElementById("post-page-heading").textContent).toBe("Edit your opportunity.");
    expect(document.getElementById("editing-indicator").hidden).toBe(false);
    expect(document.querySelector(".button-primary span").textContent).toBe("Save Changes");

    document.getElementById("title").value = "Senior Product Designer";
    document.getElementById("application-deadline").value = "";
    document.getElementById("post-job-form").dispatchEvent(new dom.window.SubmitEvent("submit", {
        bubbles: true,
        cancelable: true
    }));
    await new Promise(setImmediate);

    expect(dom.window.fetch).toHaveBeenCalledWith("/api/jobs/7", expect.objectContaining({ method: "PUT" }));
    const updatePayload = JSON.parse(dom.window.fetch.mock.calls.find(([url]) => url === "/api/jobs/7")[1].body);
    expect(updatePayload).toMatchObject({ title: "Senior Product Designer", application_deadline: "" });
    expect(document.getElementById("post-page-heading").textContent).toBe("Create an opportunity.");
    expect(document.getElementById("editing-indicator").hidden).toBe(true);
});

const request = require("supertest");
const bcrypt = require("bcrypt");
jest.mock("mysql2", () => ({ createConnection: jest.fn(() => ({ query: jest.fn(), connect: jest.fn() })) }));
const mysql = require("mysql2");
const app = require("../server/server");
const db = mysql.createConnection.mock.results[0].value;
const posting = { title: " Developer ", company: "Demo", location: "Montreal", category: "IT", job_type: "Full-time", description: "Build things" };
const validApplication = {
    jobId: 7,
    firstName: "Alex",
    lastName: "Applicant",
    email: "alex@example.com",
    phone: "",
    address: "",
    postalCode: "",
    linkedinUrl: "",
    portfolioUrl: "",
    workAuthorization: "",
    availabilityDate: "",
    salaryMin: "",
    salaryMax: "",
    relevantExperience: "",
    coverNote: "",
    resumeChoice: "profile"
};
let password;
beforeAll(async () => { password = await bcrypt.hash("test-password", 4); });
beforeEach(() => db.query.mockReset());
async function login(role = "employer") {
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 42, role, password }]));
    const agent = request.agent(app);
    const response = await agent.post("/api/login").send({ email: "demo@example.com", password: "test-password" });
    expect(response.status).toBe(200);
    return agent;
}
// These API tests mock SQL results so no class database records are changed.
test("logged-out users cannot archive", async () => {
    expect((await request(app).put("/api/jobs/7/archive")).status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
});
test("seekers cannot archive", async () => {
    const agent = await login("job_seeker"); db.query.mockClear();
    expect((await agent.put("/api/jobs/7/archive")).status).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
});
test("archive updates only the owner's posting and preserves the original archive date", async () => {
    const agent = await login();
    db.query.mockImplementationOnce((sql, params, cb) => {
        expect(sql).toContain("COALESCE(archived_at, CURRENT_TIMESTAMP)");
        expect(sql).toContain("WHERE id = ? AND employer_id = ?");
        expect(params).toEqual([7, 42]);
        cb(null, { affectedRows: 1 });
    });
    expect((await agent.put("/api/jobs/7/archive")).status).toBe(200);
});
test("another recruiter's posting cannot be archived", async () => {
    const agent = await login();
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, { affectedRows: 0 }));
    expect((await agent.put("/api/jobs/7/archive")).status).toBe(404);
});
test("invalid posting IDs never reach the database", async () => {
    const agent = await login(); db.query.mockClear();
    expect((await agent.put("/api/jobs/7abc/archive")).status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
});
test("archive database failures are reported", async () => {
    const agent = await login();
    db.query.mockImplementationOnce((sql, params, cb) => cb(new Error("offline")));
    expect((await agent.put("/api/jobs/7/archive")).status).toBe(500);
});
test("seeker search excludes archived postings", async () => {
    db.query.mockImplementationOnce((sql, params, cb) => {
        expect(sql).toContain("WHERE jobs.archived_at IS NULL");
        cb(null, []);
    });
    expect((await request(app).get("/api/jobs?q=developer")).status).toBe(200);
});
test("employers can still list archived jobs", async () => {
    const agent = await login();
    db.query.mockImplementationOnce((sql, params, cb) => {
        expect(sql).not.toContain("WHERE archived_at IS NULL");
        cb(null, [{ id: 7, archived_at: "2026-11-12", status: "archived" }]);
    });
    const response = await agent.get("/api/employer/jobs");
    expect(response.body[0].status).toBe("archived");
});
test("new applications to archived jobs are rejected before copying a resume", async () => {
    const agent = await login("job_seeker"); db.query.mockClear();
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 7, archived_at: "2026-11-12" }]));
    expect((await agent.post("/api/applications").send(validApplication)).status).toBe(409);
    expect(db.query).toHaveBeenCalledTimes(1);
});

// Simulate a posting archived after the first lookup but before the actual insert.
test("an archive during application submission cannot produce a successful application", async () => {
    const agent = await login("job_seeker");
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 7, archived_at: null }]));
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ resume_path: null }]));
    db.query.mockImplementationOnce((sql, params, cb) => {
        expect(sql).toContain("WHERE id = ? AND archived_at IS NULL");
        expect(params.at(-1)).toBe(7);
        cb(null, { affectedRows: 0 });
    });
    const response = await agent.post("/api/applications").send(validApplication);
    expect(response.status).toBe(409);
    expect(response.body.code).toBe("POSTING_UNAVAILABLE");
    expect(response.body.application).toBeUndefined();
});
test("an active posting can still accept an application through the guarded insert", async () => {
    const agent = await login("job_seeker");
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 7, archived_at: null }]));
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ resume_path: null }]));
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, { affectedRows: 1, insertId: 101 }));
    const response = await agent.post("/api/applications").send(validApplication);
    expect(response.status).toBe(201);
    expect(response.body.application.id).toBe(101);
});

test("expired deadline blocks applications even before archiving", async () => {
    const agent = await login("job_seeker"); db.query.mockClear();
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 7, archived_at: null, deadline_passed: 1 }]));
    const response = await agent.post("/api/applications").send(validApplication);
    expect(response.status).toBe(409);
    expect(response.body.code).toBe("POSTING_UNAVAILABLE");
    expect(db.query).toHaveBeenCalledTimes(1);
});

test("application details are validated before querying job availability", async () => {
    const agent = await login("job_seeker");
    db.query.mockClear();

    const response = await agent.post("/api/applications").send({ jobId: 7 });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/firstName/);
    expect(db.query).not.toHaveBeenCalled();
});

// Reopen uses the same session owner and keeps the deadline check in the write.
test("logged-out users cannot reopen", async () => {
    expect((await request(app).put("/api/jobs/7/reopen")).status).toBe(401);
    expect(db.query).not.toHaveBeenCalled();
});
test("seekers cannot reopen", async () => {
    const agent = await login("job_seeker"); db.query.mockClear();
    expect((await agent.put("/api/jobs/7/reopen")).status).toBe(403);
    expect(db.query).not.toHaveBeenCalled();
});
test("another recruiter's posting cannot be reopened", async () => {
    const agent = await login(); db.query.mockClear();
    db.query.mockImplementationOnce((sql, params, cb) => {
        expect(params).toEqual([7, 42]);
        cb(null, []);
    });
    expect((await agent.put("/api/jobs/7/reopen")).status).toBe(404);
    expect(db.query).toHaveBeenCalledTimes(1);
});
test("invalid reopen IDs never reach the database", async () => {
    const agent = await login(); db.query.mockClear();
    expect((await agent.put("/api/jobs/7abc/reopen")).status).toBe(400);
    expect(db.query).not.toHaveBeenCalled();
});
test.each([1, 0])("owner reopen reports guarded update outcome %s", async affectedRows => {
    const agent = await login();
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 7 }]));
    db.query.mockImplementationOnce((sql, params, cb) => {
        expect(sql).toContain("SET archived_at = NULL");
        expect(sql).toContain("WHERE id = ? AND employer_id = ?");
        expect(sql).toContain("deadline_at IS NULL OR deadline_at > UTC_TIMESTAMP()");
        expect(params).toEqual([7, 42]);
        cb(null, { affectedRows });
    });
    const response = await agent.put("/api/jobs/7/reopen").send({ employer_id: 99 });
    expect(response.status).toBe(affectedRows ? 200 : 409);
    if (!affectedRows) expect(response.body.message).toMatch(/deadline/);
});
test("reopen database failure does not claim success", async () => {
    const agent = await login();
    db.query.mockImplementationOnce((sql, params, cb) => cb(null, [{ id: 7 }]));
    db.query.mockImplementationOnce((sql, params, cb) => cb(new Error("offline")));
    expect((await agent.put("/api/jobs/7/reopen")).status).toBe(500);
});

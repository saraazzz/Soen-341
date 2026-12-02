const request = require("supertest");
jest.mock("mysql2", () => ({
    createConnection: jest.fn(),
    createPool: jest.fn(() => ({ query: jest.fn() }))
}));
jest.mock("mysql2/promise", () => ({
    createPool: jest.fn(() => ({ query: jest.fn() }))
}));

const originalVercel = process.env.VERCEL;
process.env.VERCEL = "1";
const mysql = require("mysql2");
const mysqlPromise = require("mysql2/promise");
// Vercel's deployment directory is not writable. Fail immediately if importing
// the app tries to create a local upload folder before any request is handled.
const fs = require("fs");
const startupMkdir = jest.spyOn(fs, "mkdirSync").mockImplementation(() => {
    throw new Error("Deployment filesystem is read-only");
});
const importDirectory = process.cwd();
let app;
try {
    process.chdir(require('path').resolve(__dirname, '..', '..'));
    app = require("../index");
} finally {
    process.chdir(importDirectory);
}
const startupDirectoryWrites = startupMkdir.mock.calls.length;
startupMkdir.mockRestore();
afterAll(() => {
    if (originalVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = originalVercel;
});

test("Vercel import creates pools without issuing schema changes or opening a listener", () => {
    expect(startupDirectoryWrites).toBe(0);
    expect(mysql.createConnection).not.toHaveBeenCalled();
    expect(mysql.createPool).toHaveBeenCalledWith(expect.objectContaining({ connectionLimit: 2 }));
    expect(mysql.createPool.mock.results[0].value.query).not.toHaveBeenCalled();
    expect(mysqlPromise.createPool.mock.results[0].value.query).not.toHaveBeenCalled();
});

test("Vercel entry dispatches liveness and database readiness to the application", async () => {
    expect((await request(app).get("/health/live")).status).toBe(200);
    mysql.createPool.mock.results[0].value.query.mockImplementationOnce((options, callback) => callback(null, []));
    const result = await request(app).get("/health/ready");
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ status: "ready" });
});

test("frontend files resolve when Vercel starts outside new_code", async () => {
    const originalDirectory = process.cwd();
    try {
        process.chdir(require('path').resolve(__dirname, '..', '..'));
        for (const url of ['/', '/login.html', '/index.js']) {
            const response = await request(app).get(url);
            expect(response.status).toBe(200);
            expect(response.text).not.toContain('Cannot GET');
        }
        const homepage = await request(app).get("/");
        expect(homepage.text).toContain("<title>CareerConnect | Find your next opportunity</title>");
        expect(homepage.text).toContain("YOUR NEXT OPPORTUNITY STARTS HERE");
        expect((await request(app).get('/uploads/private%2epdf')).status).toBe(403);
    } finally {
        process.chdir(originalDirectory);
    }
});

const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const publicDir = path.join(__dirname, "..", "public");
let dom;

afterEach(() => dom?.window.close());

function openSettingsPage(role, fetchHandler) {
    dom = new JSDOM(fs.readFileSync(path.join(publicDir, "settings.html"), "utf8"), {
        url: "http://localhost/settings.html",
        runScripts: "outside-only"
    });
    const { window } = dom;
    window.confirm = jest.fn(() => true);
    window.setTimeout = jest.fn();
    window.fetch = jest.fn(fetchHandler);
    window.eval(fs.readFileSync(path.join(publicDir, "settings.js"), "utf8"));
    return window;
}

function response(data, status = 200) {
    return { ok: status >= 200 && status < 300, status, json: async () => data };
}

async function settle() {
    await new Promise(setImmediate);
}

test.each([
    ["job_seeker", "Job seeker account"],
    ["employer", "Recruiter account"]
])("%s gets the shared settings layout and existing account details", async (role, expectedRole) => {
    const window = openSettingsPage(role, async url => {
        if (url === "/api/profile") return response({ role, email: "person@example.com" });
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    const { document } = window;
    expect(document.querySelector("h1").textContent).toBe("Settings");
    expect(document.querySelector(".page-heading > p:last-child").textContent)
        .toBe("Manage your account preferences and keep your experience personalized.");
    expect(document.getElementById("current-email").textContent).toBe("person@example.com");
    expect(document.getElementById("account-role").textContent).toBe(expectedRole);
    expect(document.querySelectorAll(".settings-card")).toHaveLength(3);
    expect(document.querySelector(".settings-navigation")).toBeNull();
    expect(document.getElementById("email-form")).not.toBeNull();
    expect(document.getElementById("password-form")).not.toBeNull();
    expect(document.getElementById("delete-form")).not.toBeNull();
});

test("email updates keep the existing endpoint and request shape and show feedback", async () => {
    const window = openSettingsPage("job_seeker", async (url, options) => {
        if (url === "/api/profile") return response({ role: "job_seeker", email: "old@example.com" });
        if (url === "/api/settings/email") return response({ message: "Email updated successfully." });
        throw new Error(`Unexpected request: ${url} ${options?.method || ""}`);
    });
    await settle();

    window.document.getElementById("new-email").value = "new@example.com";
    window.document.getElementById("email-current-password").value = "current-password";
    window.document.getElementById("email-form").dispatchEvent(
        new window.SubmitEvent("submit", { bubbles: true, cancelable: true })
    );
    await settle();

    const call = window.fetch.mock.calls.find(([url]) => url === "/api/settings/email");
    expect(call[1].method).toBe("POST");
    expect(JSON.parse(call[1].body)).toEqual({
        email: "new@example.com",
        currentPassword: "current-password"
    });
    expect(window.document.getElementById("current-email").textContent).toBe("new@example.com");
    expect(window.document.getElementById("email-message").textContent).toBe("Email updated successfully.");
    expect(window.document.querySelector("#email-form button").disabled).toBe(false);
});

test("password changes retain mismatch validation and display API errors", async () => {
    const window = openSettingsPage("employer", async url => {
        if (url === "/api/profile") return response({ role: "employer", email: "recruiter@example.com" });
        if (url === "/api/settings/password") {
            return response({ message: "Current password is incorrect." }, 401);
        }
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    const form = window.document.getElementById("password-form");
    window.document.getElementById("current-password").value = "wrong-current";
    window.document.getElementById("new-password").value = "new-password";
    window.document.getElementById("confirm-password").value = "different-password";
    form.dispatchEvent(new window.SubmitEvent("submit", { bubbles: true, cancelable: true }));
    await settle();
    expect(window.fetch.mock.calls.filter(([url]) => url === "/api/settings/password")).toHaveLength(0);
    expect(window.document.getElementById("password-message").textContent)
        .toBe("The new passwords do not match.");

    window.document.getElementById("confirm-password").value = "new-password";
    form.dispatchEvent(new window.SubmitEvent("submit", { bubbles: true, cancelable: true }));
    await settle();

    const call = window.fetch.mock.calls.find(([url]) => url === "/api/settings/password");
    expect(call[1].method).toBe("POST");
    expect(JSON.parse(call[1].body)).toEqual({
        currentPassword: "wrong-current",
        newPassword: "new-password",
        confirmPassword: "new-password"
    });
    expect(window.document.getElementById("password-message").textContent)
        .toBe("Current password is incorrect.");
    expect(window.document.querySelector("#password-form button").disabled).toBe(false);
});

test("account deletion retains typed and browser confirmation before the DELETE request", async () => {
    const window = openSettingsPage("employer", async url => {
        if (url === "/api/profile") return response({ role: "employer", email: "recruiter@example.com" });
        if (url === "/api/settings/account") return response({ message: "Could not delete account." }, 500);
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    const form = window.document.getElementById("delete-form");
    window.document.getElementById("delete-current-password").value = "current-password";
    window.document.getElementById("delete-confirmation").value = "delete";
    form.dispatchEvent(new window.SubmitEvent("submit", { bubbles: true, cancelable: true }));
    expect(window.confirm).not.toHaveBeenCalled();
    expect(window.fetch.mock.calls.filter(([url]) => url === "/api/settings/account")).toHaveLength(0);

    window.document.getElementById("delete-confirmation").value = "DELETE";
    form.dispatchEvent(new window.SubmitEvent("submit", { bubbles: true, cancelable: true }));
    await settle();

    const call = window.fetch.mock.calls.find(([url]) => url === "/api/settings/account");
    expect(window.confirm).toHaveBeenCalledTimes(1);
    expect(call[1].method).toBe("DELETE");
    expect(JSON.parse(call[1].body)).toEqual({
        currentPassword: "current-password",
        confirmation: "DELETE"
    });
    expect(window.document.getElementById("delete-message").textContent).toBe("Could not delete account.");
    expect(window.document.querySelector("#delete-form button").disabled).toBe(false);
});

test("settings page no longer renders a separate category navigation card", async () => {
    const window = openSettingsPage("job_seeker", async url => {
        if (url === "/api/profile") return response({ role: "job_seeker", email: "person@example.com" });
        throw new Error(`Unexpected request: ${url}`);
    });
    await settle();

    expect(window.document.querySelector(".settings-navigation")).toBeNull();
    expect(window.document.querySelectorAll(".settings-sections > .settings-card")).toHaveLength(3);
});

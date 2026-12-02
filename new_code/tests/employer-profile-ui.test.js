const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");

const publicDir = path.join(__dirname, "..", "public");
let dom;

afterEach(() => dom?.window.close());

function openPage(fileName) {
    dom = new JSDOM(fs.readFileSync(path.join(publicDir, fileName), "utf8"), {
        url: `http://localhost/${fileName}`,
        runScripts: "outside-only"
    });
    return dom.window;
}

function response(data, status = 200) {
    return { ok: status >= 200 && status < 300, status, json: async () => data };
}

async function settle() {
    await new Promise(setImmediate);
}

test("company profile loads existing company information without the recruitment overview", async () => {
    const window = openPage("Employer_Profile.html");
    const profile = {
        role: "employer",
        company_name: "Aurora Labs",
        contact_name: "Riley Chen",
        email: "riley@aurora.example",
        phone: "555-0123",
        location: "Montreal",
        about: "Building thoughtful software.\nA distributed team.",
        profile_picture: "uploads/aurora.png"
    };
    window.fetch = jest.fn(async url => {
        if (url === "/api/profile") return response(profile);
        throw new Error(`Unexpected request: ${url}`);
    });
    window.eval(fs.readFileSync(path.join(publicDir, "employer_profile.js"), "utf8"));
    await settle();

    const { document } = window;
    expect(document.getElementById("profile-company").textContent).toBe("Aurora Labs");
    expect(document.getElementById("profile-contact").textContent).toBe("Riley Chen");
    expect(document.getElementById("profile-email").textContent).toBe("riley@aurora.example");
    expect(document.getElementById("profile-phone").textContent).toBe("555-0123");
    expect(document.getElementById("detail-location").textContent).toBe("Montreal");
    expect(document.getElementById("profile-about").textContent).toBe(profile.about);
    expect(document.getElementById("company-logo").getAttribute("src")).toBe("uploads/aurora.png");
    expect(document.querySelector(".recruitment-card")).toBeNull();
    expect(window.fetch).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".identity-edit").getAttribute("href")).toBe("Employer_Edit_Profile.html");
});

test("company profile image uploads through the existing avatar endpoint", async () => {
    const window = openPage("Employer_Profile.html");
    window.confirm = jest.fn(() => true);
    window.URL.createObjectURL = jest.fn(() => "blob:company-preview");
    window.URL.revokeObjectURL = jest.fn();
    window.fetch = jest.fn(async (url, options = {}) => {
        if (url === "/api/profile") {
            return response({ role: "employer", profile_picture: "images/default.png" });
        }
        if (url === "/api/profile/avatar" && options.method === "POST") {
            return response({ profile_picture: "uploads/new-logo.webp" });
        }
        if (url === "/api/profile/avatar" && options.method === "DELETE") {
            return response({ profile_picture: "images/default.png" });
        }
        throw new Error(`Unexpected request: ${url}`);
    });
    window.eval(fs.readFileSync(path.join(publicDir, "employer_profile.js"), "utf8"));
    await settle();

    const input = window.document.getElementById("file-path");
    const file = new window.File(["image"], "new-logo.webp", { type: "image/webp" });
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    input.dispatchEvent(new window.Event("change"));
    await settle();

    const uploadCall = window.fetch.mock.calls.find(([url]) => url === "/api/profile/avatar");
    expect(uploadCall[1].method).toBe("POST");
    expect(uploadCall[1].body.get("avatar")).toBe(file);
    expect(window.document.getElementById("company-logo").getAttribute("src")).toBe("uploads/new-logo.webp");
    expect(window.document.getElementById("profile-message").textContent).toBe("Company logo updated successfully.");

    window.document.getElementById("delete-avatar-btn").click();
    await settle();
    expect(window.fetch).toHaveBeenCalledWith("/api/profile/avatar", { method: "DELETE" });
    expect(window.document.getElementById("company-logo").getAttribute("src")).toBe("images/default.png");
});

test("edit page populates existing profile values and cancel returns to company profile", async () => {
    const window = openPage("Employer_Edit_Profile.html");
    window.fetch = jest.fn(async url => {
        if (url === "/api/profile") {
            return response({
                role: "employer",
                company_name: "Aurora Labs",
                contact_name: "Riley Chen",
                email: "riley@aurora.example",
                phone: "555-0123",
                location: "Montreal",
                about: "Building thoughtful software.",
                profile_picture: "uploads/aurora.png"
            });
        }
        throw new Error(`Unexpected request: ${url}`);
    });
    window.eval(fs.readFileSync(path.join(publicDir, "Employer_Edit_Profile.js"), "utf8"));
    await settle();

    const { document } = window;
    expect(document.getElementById("companyName").value).toBe("Aurora Labs");
    expect(document.getElementById("contactName").value).toBe("Riley Chen");
    expect(document.getElementById("email").value).toBe("riley@aurora.example");
    expect(document.getElementById("number").value).toBe("555-0123");
    expect(document.getElementById("location").value).toBe("Montreal");
    expect(document.getElementById("about").value).toBe("Building thoughtful software.");
    expect(document.getElementById("company-logo-preview").getAttribute("src")).toBe("uploads/aurora.png");
    expect(document.querySelector(".form-actions .cancel")?.getAttribute("href")).toBe("Employer_Profile.html");
    expect(document.querySelector(".form-actions a").getAttribute("href")).toBe("Employer_Profile.html");
});

test("edit form shows inline validation and submits the existing profile API payload", async () => {
    const window = openPage("Employer_Edit_Profile.html");
    window.fetch = jest.fn(async (url, options = {}) => {
        if (url === "/api/profile" && !options.method) return response({ role: "employer" });
        if (url === "/api/profile" && options.method === "PUT") {
            return response({ message: "Employer profile updated successfully!" });
        }
        throw new Error(`Unexpected request: ${url}`);
    });
    window.eval(fs.readFileSync(path.join(publicDir, "Employer_Edit_Profile.js"), "utf8"));
    await settle();

    const form = window.document.querySelector(".company-edit-form");
    form.dispatchEvent(new window.SubmitEvent("submit", { bubbles: true, cancelable: true }));
    expect(window.document.getElementById("companyName").getAttribute("aria-invalid")).toBe("true");
    expect(window.document.getElementById("edit-message").textContent).toContain("review the highlighted fields");
    expect(window.fetch).toHaveBeenCalledTimes(1);

    window.document.getElementById("companyName").value = "Aurora Labs";
    window.document.getElementById("contactName").value = "Riley Chen";
    window.document.getElementById("email").value = "riley@aurora.example";
    window.document.getElementById("number").value = "555-0123";
    window.document.getElementById("location").value = "Montreal";
    window.document.getElementById("about").value = "A thoughtful team.";
    form.dispatchEvent(new window.SubmitEvent("submit", { bubbles: true, cancelable: true }));
    await settle();

    const updateCall = window.fetch.mock.calls.find(([, options = {}]) => options.method === "PUT");
    expect(updateCall[0]).toBe("/api/profile");
    expect(JSON.parse(updateCall[1].body)).toEqual({
        companyName: "Aurora Labs",
        contactName: "Riley Chen",
        email: "riley@aurora.example",
        phone: "555-0123",
        location: "Montreal",
        about: "A thoughtful team."
    });
    expect(window.document.getElementById("edit-message").textContent).toBe("Employer profile updated successfully!");
    expect(window.document.getElementById("edit-message").classList.contains("is-success")).toBe(true);
});

test("edit page uploads a profile image and reports API failures inline", async () => {
    const window = openPage("Employer_Edit_Profile.html");
    window.URL.createObjectURL = jest.fn(() => "blob:edit-preview");
    window.URL.revokeObjectURL = jest.fn();
    window.fetch = jest.fn(async (url, options = {}) => {
        if (url === "/api/profile" && !options.method) return response({ role: "employer" });
        if (url === "/api/profile/avatar") return response({ message: "Image upload failed." }, 400);
        throw new Error(`Unexpected request: ${url}`);
    });
    window.eval(fs.readFileSync(path.join(publicDir, "Employer_Edit_Profile.js"), "utf8"));
    await settle();

    const input = window.document.getElementById("file-path");
    const file = new window.File(["image"], "logo.png", { type: "image/png" });
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    input.dispatchEvent(new window.Event("change"));
    await settle();

    expect(window.fetch).toHaveBeenCalledWith("/api/profile/avatar", expect.objectContaining({ method: "POST" }));
    expect(window.document.getElementById("edit-message").textContent).toBe("Image upload failed.");
    expect(window.document.getElementById("edit-message").classList.contains("is-error")).toBe(true);
});

const fs = require("fs");
const path = require("path");

const publicDir = path.join(__dirname, "..", "public");

function findHtmlFiles(directory) {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const entryPath = path.join(directory, entry.name);
        return entry.isDirectory()
            ? findHtmlFiles(entryPath)
            : entry.name.endsWith(".html") ? [entryPath] : [];
    });
}

test("all pages use the shared CareerConnect logo directly or through shared navigation", () => {
    const navigation = fs.readFileSync(path.join(publicDir, "nav-bar.js"), "utf8");
    expect(navigation).toContain('src="images/careerconnect-logo.png"');
    expect(fs.existsSync(path.join(publicDir, "images", "careerconnect-logo.png"))).toBe(true);

    const htmlFiles = findHtmlFiles(publicDir);
    expect(htmlFiles.length).toBeGreaterThan(0);

    htmlFiles.forEach(filePath => {
        const html = fs.readFileSync(filePath, "utf8");
        const logoSources = [...html.matchAll(/src=["']([^"']*careerconnect-logo\.png)["']/g)];
        const usesSharedNavigation = html.includes("nav-bar.js");

        expect(logoSources.length > 0 || usesSharedNavigation).toBe(true);
        logoSources.forEach(([, source]) => {
            expect(fs.existsSync(path.resolve(path.dirname(filePath), source))).toBe(true);
        });
    });
});

test("all pages use the shared transparent favicon asset", () => {
    const faviconPath = path.join(publicDir, "images", "tab-logo.png");
    const favicon = fs.readFileSync(faviconPath);
    expect(favicon.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    expect(favicon.readUInt32BE(16)).toBe(64);
    expect(favicon.readUInt32BE(20)).toBe(64);
    expect(favicon[25]).toBe(6);

    const htmlFiles = findHtmlFiles(publicDir);
    htmlFiles.forEach(filePath => {
        const html = fs.readFileSync(filePath, "utf8");
        const icons = [...html.matchAll(/<link\b(?=[^>]*\brel=["']icon["'])[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)];
        expect(icons).toHaveLength(1);
        expect(path.resolve(path.dirname(filePath), icons[0][1])).toBe(faviconPath);
    });
});

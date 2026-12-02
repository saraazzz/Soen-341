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

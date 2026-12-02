require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");

const fs = require("fs");
const path = require("path");

const bcrypt = require("bcrypt");
const { readRuntimeConfig } = require("./runtime-config");
const { databaseOptions } = require("./database-options");
const { createSessionResources, establishSession } = require("./session-config");
const { createMaintenanceHandler } = require("./maintenance");

const { enabled: cloudEnabled, isCloudFile, cloudFiles, UPLOAD_BYTES } = require("./cloud-files");
const multer = require("multer");
const mammoth = require("mammoth");
const WordExtractor = require("word-extractor");
const APPLICATION_UPLOAD_DIR = path.join(__dirname, "private", "application-resumes");
const requireLogin = (req, res, next) => {
    if (!req.session?.userId) {
        return res.status(401).json({ message: "Please log in first." });
    }
    next();
};
const storage = multer.diskStorage({
    // A string destination makes Multer create the folder during startup.
    // Only local uploads need this folder; Vercel uses the R2 routes instead.
    destination: (req, file, cb) => {
        const directory = path.join(__dirname, "..", "public", "uploads");
        fs.mkdir(directory, { recursive: true }, err => cb(err, directory));
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `${Date.now()}-${file.fieldname}${ext}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB max
    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.png', '.jpg', '.jpeg', '.webp'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (!allowedExtensions.includes(ext) || !file.mimetype.startsWith('image/')) {
            const error = new Error('Only image files (PNG, JPG, JPEG, WEBP) are allowed.');
            error.code = 'INVALID_FILE_TYPE';
            return cb(error, false);
        }
        cb(null, true);
    }
});

const handleAvatarUpload = (req, res, next) => {
    upload.single('avatar')(req, res, (err) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ message: 'Profile picture must be 5 MB or smaller.' });
            }
            if (err.code === 'INVALID_FILE_TYPE') {
                return res.status(400).json({ message: err.message });
            }
            return res.status(400).json({ message: 'Could not upload profile picture.' });
        }
        next();
    });
};
const resumeStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        fs.mkdir(PROFILE_RESUME_DIR, { recursive: true }, (err) => {
            cb(err, PROFILE_RESUME_DIR);
        });
    },
    filename: (req, file, cb) => {
        const originalName = path.basename(file.originalname);
        const extension = path.extname(originalName);
        const baseName = path.basename(originalName, extension).replace(/[^a-zA-Z0-9_-]/g, "_");
        cb(null, `${Date.now()}-${baseName || file.fieldname}${extension}`);
    }
});
const resumeUpload = multer({
    storage: resumeStorage,
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
    fileFilter: (req, file, cb) => {
        const allowedExtensions = ['.pdf', '.doc', '.docx'];
        const ext = path.extname(file.originalname).toLowerCase();
        if (!allowedExtensions.includes(ext)) {
            const error = new Error('Your profile resume must be a PDF, DOC, or DOCX file.');
            error.code = 'INVALID_FILE_TYPE';
            return cb(error, false);
        }
        cb(null, true);
    }
});

const handleResumeUpload = (req, res, next) => {
    resumeUpload.single('resume')(req, res, (err) => {
        if (err) {
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ message: 'Resume must be 10 MB or smaller.' });
            }
            if (err.code === 'INVALID_FILE_TYPE') {
                return res.status(400).json({ message: err.message });
            }
            return res.status(400).json({ message: 'Could not upload resume.' });
        }
        next();
    });
};
const applicationUploadStorage = multer.diskStorage({
    destination: (req, file, callback) => {
        fs.mkdir(APPLICATION_UPLOAD_DIR, { recursive: true }, (error) => {
            callback(error, APPLICATION_UPLOAD_DIR);
        });
    },
    filename: (req, file, callback) => {
        const originalName = path.basename(file.originalname);
        const extension = path.extname(originalName);
        const baseName = path.basename(originalName, extension).replace(/[^a-zA-Z0-9_-]/g, "_");
        callback(null, `${Date.now()}-${baseName || file.fieldname}${extension}`);
    }
});
const applicationUpload = multer({
    storage: cloudEnabled() ? multer.memoryStorage() : applicationUploadStorage,
    limits: { fileSize: cloudEnabled() ? UPLOAD_BYTES : 10 * 1024 * 1024, files: 2, fields: 30, fieldSize: 16000 }
}).fields([
    { name: "resume", maxCount: 1 },
    { name: "coverLetter", maxCount: 1 }
]);
const handleApplicationUploads = (req, res, next) => {
    if (!req.session?.userId) return res.status(401).json({ message: "Not logged in." });
    if (req.session.role !== "job_seeker") return res.status(403).json({ message: "Only job seekers can apply for jobs." });
    applicationUpload(req, res, (error) => {
        if (error) {
            console.error("Application document upload error:", error);
            const message = error.code === "LIMIT_FILE_SIZE"
                ? `Each application document must be ${cloudEnabled() ? 1.5 : 10} MB or smaller.`
                : error instanceof multer.MulterError
                    ? "The application documents could not be uploaded."
                    : "Could not process application documents.";
            return res.status(error instanceof multer.MulterError ? 400 : 500).json({ message });
        }
        next();
    });
};
const {
    PUBLIC_DIR,
    APPLICATION_RESUME_DIR,
    PROFILE_RESUME_DIR,
    resolveProfileResume,
    migrateLegacyProfileResumes,
    snapshotProfileResume,
    storeUploadedFile,
    resolveStoredResume,
    resolveStoredApplicationDocument,
    removeStoredResume,
    unlinkPublicUpload,
    unlinkProfileResume
} = require("./application-resumes");
migrateLegacyProfileResumes();
const {
    authorizeSeeker,
    authorizeEmployer,
    selectVisibleApplications,
    selectVisibleApplication,
    canDownloadSubmittedResume,
    canDownloadEmployerAdditionalDocument,
    summarizeApplications,
    presentEmployerApplication,
    SEEKER_LIST_SQL,
    SEEKER_DETAIL_SQL,
    SEEKER_RESUME_SQL,
    EMPLOYER_LIST_SQL,
    EMPLOYER_RESUME_SQL,
    EMPLOYER_ADDITIONAL_DOCUMENT_SQL
} = require("./application-metrics");
const {
    createNotification,
    checkAndNotifyDeadlines
} = require("./notifications");
const { parseDeadline } = require("./posting-deadlines");
const { startDeadlineArchiver } = require("./deadline-archiver");
const app = express();
const runtime = readRuntimeConfig();
const PORT = runtime.port;
const sessionResources = createSessionResources(runtime);
app.locals.prepareSessionStore = () => sessionResources.ready();
app.set("trust proxy", runtime.trustProxy);

// Liveness does not need a database or an authenticated session.
app.get("/health/live", (req, res) => res.json({ status: "ok" }));
app.get("/health/ready", (req, res) => {
    db.query({ sql: "SELECT 1", timeout: 3000 }, (error) => {
        res.set("Cache-Control", "no-store");
        res.status(error ? 503 : 200).json({ status: error ? "unavailable" : "ready" });
    });
});
// The scheduler authenticates with its own secret, without creating a session.
app.get("/api/internal/maintenance", (req, res) => createMaintenanceHandler(db, {
    secret: process.env.CRON_SECRET,
    mysqlSessions: runtime.sessionStore === "mysql"
})(req, res));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());


app.use(sessionResources.middleware);
// Resume ownership checks need the identity established by session middleware.
app.use('/api/resumes', require('./routes/resumes'));
app.use("/api", require("./routes/cloud-profile"));
app.get("/api/storage/config", (req, res) => res.json({ maxUploadBytes: cloudEnabled() ? UPLOAD_BYTES : 10 * 1024 * 1024 }));
app.use('/api/feedback', require('./routes/feedback'));
app.use('/api/job-matching', require('./routes/job-matching'));

// Block direct public HTTP access to any legacy resume files in public/uploads/ (including URL-encoded)
app.use('/uploads', (req, res, next) => {
    let decodedPath;
    try {
        decodedPath = decodeURIComponent(req.path);
    } catch {
        return res.status(400).json({ message: 'Invalid path.' });
    }
    if (/\.(pdf|docx?)$/i.test(decodedPath)) {
        return res.status(403).json({ message: 'Resumes are private. Please use the authorized route.' });
    }
    next();
});


// Serve frontend files
// Vercel may start from the repository root rather than new_code.
app.get("/", (req, res) => res.sendFile(path.join(PUBLIC_DIR, "index.html")));
app.use(express.static(PUBLIC_DIR, { index: false }));


 // MySQL connection
// A function instance can process concurrent requests and outlive an idle
// database connection. A small pool replaces closed connections on Vercel.
const db = process.env.VERCEL === "1"
    ? mysql.createPool({ ...databaseOptions(), connectionLimit: 2, maxIdle: 0, idleTimeout: 1000 })
    : mysql.createConnection(databaseOptions());

app.set("db", db);

// Render Word resumes as HTML so the profile can display them inside its iframe.
app.get('/api/profile/resume/preview', (req, res) => {
    if (!req.session.userId) return res.status(401).send('Please log in to view your resume.');
    if (req.session.role !== 'job_seeker') return res.status(403).send('Only job seekers can view this resume preview.');

    db.query('SELECT resume_path FROM job_seeker_profiles WHERE user_id = ?', [req.session.userId], async (err, rows) => {
        try {
            if (err) return res.status(500).send('Could not load your resume.');
            const resumePath = rows[0]?.resume_path;
            if (!resumePath) return res.status(404).send('No resume is saved to your profile.');

            const extension = path.extname(resumePath).toLowerCase();
            if (!['.doc', '.docx'].includes(extension)) {
                return res.status(400).send('Only DOC and DOCX files use this preview.');
            }

            const file = resolveProfileResume(resumePath);
            if (!file) {
                return res.status(404).send('Your resume file could not be found.');
            }
            if (fs.statSync(file).size > 10 * 1024 * 1024) {
                return res.status(413).send('Resume files must be 10 MB or smaller to preview.');
            }

            let documentHtml;
            if (extension === '.docx') {
                const converted = await mammoth.convertToHtml({ path: file });
                documentHtml = converted.value;
            } else {
                const document = await new WordExtractor().extract(file);
                const escapeHtml = (text) => text.replace(/[&<>"']/g, (character) => ({
                    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
                })[character]);
                documentHtml = document.getBody().split(/\r?\n\s*\r?\n/)
                    .map((paragraph) => paragraph.trim())
                    .filter(Boolean)
                    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\r?\n/g, '<br>')}</p>`)
                    .join('\n');
            }

            if (!documentHtml.trim()) return res.status(422).send('No readable text was found in this Word resume.');

            res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; img-src data:; frame-ancestors 'self'");
            res.set('X-Content-Type-Options', 'nosniff');
            res.type('html').send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
*{box-sizing:border-box}body{margin:0;padding:32px;background:#f3f4f6;color:#1f2937;font:14px/1.55 Arial,sans-serif}
.page{max-width:800px;min-height:100%;margin:0 auto;padding:48px;background:#fff;box-shadow:0 1px 8px #0002;overflow-wrap:anywhere}
h1,h2,h3{line-height:1.25}p{margin:0 0 12px}ul,ol{padding-left:24px}table{width:100%;border-collapse:collapse}td,th{padding:6px;border:1px solid #d1d5db}
@media(max-width:600px){body{padding:0}.page{padding:24px}}
</style></head><body><main class="page">${documentHtml}</main></body></html>`);
        } catch (previewError) {
            console.error('Resume preview error:', previewError);
            res.status(422).send('Could not render this Word resume. Try saving it again as DOCX or PDF.');
        }
    });
});
// Securely serve the candidate's profile resume (PDF) behind authentication
app.get('/api/profile/resume', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Please log in first.' });
    if (req.session.role !== 'job_seeker') return res.status(403).json({ message: 'Only job seekers can access this resume.' });

    db.query('SELECT resume_path FROM job_seeker_profiles WHERE user_id = ?', [req.session.userId], (err, rows) => {
        if (err) return res.status(500).json({ message: 'Error retrieving resume.' });
        const resumePath = rows[0]?.resume_path;
        if (!resumePath) return res.status(404).json({ message: 'No resume found.' });

        const file = resolveProfileResume(resumePath);
        if (!file) return res.status(404).json({ message: 'Resume file could not be found.' });

        res.set("Cache-Control", "private, no-store");
        res.sendFile(path.basename(file), { root: path.dirname(file) });
    });
});

// Test route
app.get("/api/test", (req, res) => {

    res.json({
        message: "The server is working!"
    });

});


const dns = require("dns");

async function hasValidEmailDomain(email) {
    if (process.env.NODE_ENV === "test") return true;
    const parts = String(email || "").trim().split("@");
    if (parts.length !== 2 || !parts[1]) return false;
    const domain = parts[1];
    try {
        const records = await Promise.race([
            dns.promises.resolveMx(domain),
            new Promise((_, reject) => setTimeout(() => reject(new Error("ETIMEOUT")), 3000))
        ]);
        return Array.isArray(records) && records.length > 0;
    } catch (err) {
        if (err && (err.code === "ENOTFOUND" || err.code === "ENODATA" || err.code === "EBADNAME")) {
            return false;
        }
        return true; // Fail open on transient network/DNS timeouts
    }
}

app.post("/api/register/job-seeker", async (req, res) => {

    const {
        firstName,
        lastName,
        email,
        password
    } = req.body;

    try {
        if (!(await hasValidEmailDomain(email))) {
            return res.status(400).json({ message: "That email domain cannot receive emails. Please use a valid email address." });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save account to users table
        const userSql = `
            INSERT INTO users (email, password, role)
            VALUES (?, ?, ?)
        `;

        db.query(
            userSql,
            [email, hashedPassword, "job_seeker"],
            (error, result) => {

                if (error) {
                    console.error("Registration error:", error);

                    return res.status(500).json({
                        message: "Could not create account."
                    });
                }

                // Get the ID of the newly created user
                const userId = result.insertId;

                // Create the user's profile
                const profileSql = `
                    INSERT INTO job_seeker_profiles
                    (user_id, first_name, last_name)
                    VALUES (?, ?, ?)
                `;

                db.query(
                    profileSql,
                    [userId, firstName, lastName],
                    (profileError) => {

                        if (profileError) {
                            console.error(
                                "Profile creation error:",
                                profileError
                            );

                            return res.status(500).json({
                                message: "Account created, but profile could not be created."
                            });
                        }

                        establishSession(req, res, userId, "job_seeker", {
                            message: "Job Seeker account created successfully!"
                        });
                    }
                );
            }
        );

    } catch (error) {

        console.error("Password hashing error:", error);

        res.status(500).json({
            message: "Something went wrong."
        });
    }
});



app.post("/api/register/employer", async (req, res) => {
    const {
        companyName,
        contactName,
        email,
        password
    } = req.body;

    try {
        if (!(await hasValidEmailDomain(email))) {
            return res.status(400).json({ message: "That email domain cannot receive emails. Please use a valid email address." });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const userSql = `
            INSERT INTO users (email, password, role)
            VALUES (?, ?, ?)
        `;

        db.query(
            userSql,
            [email, hashedPassword, "employer"],
            (error, result) => {
                if (error) {
                    console.error("Employer registration error:", error);

                    if (error.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "That email is already being used."
                        });
                    }

                    return res.status(500).json({
                        message: "Could not create employer account."
                    });
                }

                const userId = result.insertId;

                const profileSql = `
                    INSERT INTO employer_profiles
                    (user_id, company_name, contact_name)
                    VALUES (?, ?, ?)
                `;

                db.query(
                    profileSql,
                    [userId, companyName, contactName],
                    (profileError) => {
                        if (profileError) {
                            console.error(
                                "Employer profile creation error:",
                                profileError
                            );

                            return res.status(500).json({
                                message: "Account created, but employer profile could not be created."
                            });
                        }

                        establishSession(req, res, userId, "employer", {
                            message: "Employer account created successfully!"
                        });
                    }
                );
            }
        );
    } catch (error) {
        console.error("Password hashing error:", error);

        res.status(500).json({
            message: "Something went wrong."
        });
    }
});



app.post("/api/login", (req, res) => {

    const { email, password } = req.body;

    const sql = `
        SELECT *
        FROM users
        WHERE email = ?
    `;

    db.query(sql, [email], async (error, results) => {

        if (error) {
            console.error("Login error:", error);

            return res.status(500).json({
                message: "Something went wrong."
            });
        }

        // No account with this email
        if (results.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const user = results[0];

        // Compare entered password with hashed password
        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        establishSession(req, res, user.id, user.role, {
            message: "Login successful!",
            role: user.role
        });
    });
});

app.get("/api/profile", (req, res) => {

    // Check if someone is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const userId = req.session.userId;
    const role = req.session.role;

    let sql;

    // Job seeker profile
    if (role === "job_seeker") {

        sql = `
            SELECT
                users.id,
                users.email,
                users.role,
                job_seeker_profiles.first_name,
                job_seeker_profiles.last_name,
                job_seeker_profiles.phone,
                job_seeker_profiles.location,
                job_seeker_profiles.address,
                job_seeker_profiles.postal_code,
                job_seeker_profiles.about,
                job_seeker_profiles.profile_picture,
                job_seeker_profiles.resume_path
            FROM users
            LEFT JOIN job_seeker_profiles
                ON users.id = job_seeker_profiles.user_id
            WHERE users.id = ?
        `;

    // Employer profile
    } else if (role === "employer") {

        sql = `
            SELECT
                users.id,
                users.email,
                users.role,
                employer_profiles.company_name,
                employer_profiles.contact_name,
                employer_profiles.phone,
                employer_profiles.location,
                employer_profiles.about,
                employer_profiles.profile_picture
            FROM users
            LEFT JOIN employer_profiles
                ON users.id = employer_profiles.user_id
            WHERE users.id = ?
        `;

    } else {

        return res.status(400).json({
            message: "Invalid user role."
        });
    }

    db.query(sql, [userId], (error, results) => {

        if (error) {
            console.error("Profile retrieval error:", error);

            return res.status(500).json({
                message: "Could not retrieve profile."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "Profile not found."
            });
        }

        res.json(results[0]);
    });
});

app.get("/api/profile/skills", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const userId = req.session.userId;

    const sql = `
        SELECT skill
        FROM job_seeker_skills
        WHERE user_id = ?
        ORDER BY skill
    `;

    db.query(sql, [userId], (error, results) => {
        if (error) {
            console.error("Skills retrieval error:", error);

            return res.status(500).json({
                message: "Could not retrieve skills."
            });
        }

        res.json(results);
    });
});

app.put("/api/profile/skills", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    if (req.session.role !== "job_seeker") {
        return res.status(403).json({
            message: "Only job seekers can update skills."
        });
    }

    const userId = req.session.userId;
    const skills = req.body.skills;

    if (!Array.isArray(skills)) {
        return res.status(400).json({
            message: "Invalid skills."
        });
    }

    // Delete the user's existing skills first
    const deleteSql = `
        DELETE FROM job_seeker_skills
        WHERE user_id = ?
    `;

    db.query(deleteSql, [userId], (deleteError) => {
        if (deleteError) {
            console.error("Skills deletion error:", deleteError);

            return res.status(500).json({
                message: "Could not update skills."
            });
        }

        // If the user selected no skills, we're done
        if (skills.length === 0) {
            return res.json({
                message: "Skills updated successfully!"
            });
        }

        const insertSql = `
            INSERT INTO job_seeker_skills (user_id, skill)
            VALUES ?
        `;

        const values = skills.map((skill) => [userId, skill]);

        db.query(insertSql, [values], (insertError) => {
            if (insertError) {
                console.error("Skills insertion error:", insertError);

                return res.status(500).json({
                    message: "Could not save skills."
                });
            }

            res.json({
                message: "Skills updated successfully!"
            });
        });
    });
});




app.put("/api/profile", (req, res) => {

    // Check if someone is logged in
    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    const userId = req.session.userId;
    const role = req.session.role;

    const {
        firstName,
        lastName,
        companyName,
        contactName,
        email,
        phone,
        location,
        address,
        postalCode,
        about
    } = req.body;

    const optionalText = (value) => {
        if (value == null) return null;
        const text = String(value).trim();
        return text === "" ? null : text;
    };

    // Update email in users table
    if (!email) {
        return res.status(400).json({
            message: "Email is required."
        });
    }

    const userSql = `
        UPDATE users
        SET email = ?
        WHERE id = ?
    `;

    db.query(
        userSql,
        [email, userId],
        (error) => {

            if (error) {

                console.error("Email update error:", error);

                // Email already belongs to another account
                if (error.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "That email is already being used."
                    });
                }

                return res.status(500).json({
                    message: "Could not update email."
                });
            }

            // JOB SEEKER
            if (role === "job_seeker") {

                if (!firstName || !lastName) {
                    return res.status(400).json({
                        message: "First name and last name are required."
                    });
                }

                const profileSql = `
                    UPDATE job_seeker_profiles
                    SET
                        first_name = ?,
                        last_name = ?,
                        phone = ?,
                        location = ?,
                        address = ?,
                        postal_code = ?,
                        about = ?
                    WHERE user_id = ?
                `;

                db.query(
                    profileSql,
                    [
                        firstName,
                        lastName,
                        optionalText(phone),
                        optionalText(location),
                        optionalText(address),
                        optionalText(postalCode),
                        optionalText(about),
                        userId
                    ],
                    (profileError) => {

                        if (profileError) {

                            console.error(
                                "Job seeker profile update error:",
                                profileError
                            );

                            return res.status(500).json({
                                message: "Email updated, but profile could not be updated."
                            });
                        }

                        res.json({
                            message: "Profile updated successfully!"
                        });
                    }
                );

            // EMPLOYER
            } else if (role === "employer") {

                if (!companyName) {
                    return res.status(400).json({
                        message: "Company name is required."
                    });
                }

                const profileSql = `
                    UPDATE employer_profiles
                    SET
                        company_name = ?,
                        contact_name = ?,
                        phone = ?,
                        location = ?,
                        about = ?
                    WHERE user_id = ?
                `;

                db.query(
                    profileSql,
                    [
                        companyName,
                        contactName,
                        phone,
                        location,
                        about,
                        userId
                    ],
                    (profileError) => {

                        if (profileError) {

                            console.error(
                                "Employer profile update error:",
                                profileError
                            );

                            return res.status(500).json({
                                message: "Email updated, but employer profile could not be updated."
                            });
                        }

                        res.json({
                            message: "Employer profile updated successfully!"
                        });
                    }
                );

            } else {

                return res.status(400).json({
                    message: "Invalid user role."
                });
            }
        }
    );
});



 // ==========================================
 // SETTINGS: CHANGE EMAIL
 // ==========================================

app.post("/api/settings/email", (req, res) => {
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).json({ message: "Not logged in." });
    }

    const { email, currentPassword } = req.body;

    if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof currentPassword !== "string" ||
        !currentPassword
    ) {
        return res.status(400).json({
            message: "Enter a valid email and your current password."
        });
    }

    db.query(
        "SELECT password FROM users WHERE id = ?",
        [userId],
        async (error, results) => {
            if (error) {
                return res.status(500).json({
                    message: "Could not verify your account."
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    message: "Account not found."
                });
            }

            try {
                const matches = await bcrypt.compare(
                    currentPassword,
                    results[0].password
                );

                if (!matches) {
                    return res.status(401).json({
                        message: "Current password is incorrect."
                    });
                }

                db.query(
                    "UPDATE users SET email = ? WHERE id = ?",
                    [email.trim(), userId],
                    (updateError) => {
                        if (updateError?.code === "ER_DUP_ENTRY") {
                            return res.status(409).json({
                                message: "That email is already in use."
                            });
                        }

                        if (updateError) {
                            return res.status(500).json({
                                message: "Could not update email."
                            });
                        }

                        return res.json({
                            message: "Email updated successfully."
                        });
                    }
                );
            } catch (error) {
                return res.status(500).json({
                    message: "Could not verify your password."
                });
            }
        }
    );
});


// ==========================================
// SETTINGS: CHANGE PASSWORD
// ==========================================

app.post("/api/settings/password", (req, res) => {
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).json({ message: "Not logged in." });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (
        typeof currentPassword !== "string" ||
        typeof newPassword !== "string" ||
        typeof confirmPassword !== "string" ||
        !currentPassword ||
        newPassword.length < 8 ||
        newPassword !== confirmPassword
    ) {
        return res.status(400).json({
            message: "Use a new password of at least 8 characters and make sure both entries match."
        });
    }

    db.query(
        "SELECT password FROM users WHERE id = ?",
        [userId],
        async (error, results) => {
            if (error) {
                return res.status(500).json({
                    message: "Could not verify your account."
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    message: "Account not found."
                });
            }

            try {
                const matches = await bcrypt.compare(
                    currentPassword,
                    results[0].password
                );

                if (!matches) {
                    return res.status(401).json({
                        message: "Current password is incorrect."
                    });
                }

                const hashedPassword = await bcrypt.hash(newPassword, 10);

                db.query(
                    "UPDATE users SET password = ? WHERE id = ?",
                    [hashedPassword, userId],
                    (updateError) => {
                        if (updateError) {
                            return res.status(500).json({
                                message: "Could not update password."
                            });
                        }

                        // Require the user to log in again.
                        req.session.destroy((sessionError) => {
                            if (sessionError) {
                                console.error("Session destruction error:", sessionError);
                            }

                            return res.json({
                                message: "Password updated. Please log in again."
                            });
                        });
                    }
                );
            } catch (error) {
                console.error("Password update error:", error);

                return res.status(500).json({
                    message: "Could not update password."
                });
            }
        }
    );
});



// ==========================================
// SETTINGS: DELETE ACCOUNT
// ==========================================

app.delete("/api/settings/account", (req, res) => {
    const userId = req.session.userId;

    if (!userId) {
        return res.status(401).json({ message: "Not logged in." });
    }

    const { currentPassword, confirmation } = req.body;

    if (
        typeof currentPassword !== "string" ||
        !currentPassword ||
        confirmation !== "DELETE"
    ) {
        return res.status(400).json({
            message: 'Enter your current password and type "DELETE" to confirm.'
        });
    }

    db.query(
        "SELECT password FROM users WHERE id = ?",
        [userId],
        async (error, results) => {
            if (error) {
                return res.status(500).json({
                    message: "Could not verify your account."
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    message: "Account not found."
                });
            }

            try {
                const matches = await bcrypt.compare(
                    currentPassword,
                    results[0].password
                );

                if (!matches) {
                    return res.status(401).json({
                        message: "Current password is incorrect."
                    });
                }

                // Related records are removed by the database's
                // existing ON DELETE CASCADE foreign keys.
                db.query(
                    "DELETE FROM users WHERE id = ?",
                    [userId],
                    (deleteError, result) => {
                        if (deleteError) {
                            console.error("Account deletion error:", deleteError);

                            return res.status(500).json({
                                message: "Could not delete account."
                            });
                        }

                        if (result.affectedRows === 0) {
                            return res.status(404).json({
                                message: "Account not found."
                            });
                        }

                        req.session.destroy((sessionError) => {
                            if (sessionError) {
                                console.error("Session destruction error:", sessionError);
                            }

                            return res.json({
                                message: "Account deleted successfully."
                            });
                        });
                    }
                );
            } catch (error) {
                console.error("Account verification error:", error);

                return res.status(500).json({
                    message: "Could not verify your password."
                });
            }
        }
    );
});










// ==========================================
// RECRUITER JOB POSTING ENDPOINTS
// ==========================================

// Create a new job posting (Recruiter only!)
app.post("/api/jobs", (req, res) => {

    //Authentification check
    if (!req.session.userId) {
        return res.status(401).json({
            message: "You must be logged in to post a job offer."
        });
    }
    if (req.session.role !== "employer") {
        return res.status(403).json({
            message: "Access denied. Only employers can create job postings."
        });
    }

    const{
        title,
        company,
        location,
        category,
        job_type,
        description
    } =req.body;

    //Validation check for required fields
     if (!title || !company || !location || !category || !job_type || !description) {
        return res.status(400).json({
            message: "All fields are required."
        });
    }

    const validJobTypes = ["Full-time", "Part-time", "Contract", "Internship"];
    if (!validJobTypes.includes(job_type)) {
        return res.status(400).json({
            message: "Invalid job type. Must be one of: Full-time, Part-time, Contract, Internship."
        });
    }

    // Blank deadlines stay open indefinitely; validate Toronto dates before writing.
    let deadline;
    try { deadline = parseDeadline(req.body.application_deadline); }
    catch (error) { return res.status(400).json({ message: error.message }); }

    //Insert into the jobs table for the database
    const sql=`
        INSERT INTO jobs (employer_id, title, company, location, category, job_type, description, deadline_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    db.query(
        sql,
        [
            req.session.userId,
            title.trim(),
            company.trim(),
            location.trim(),
            category.trim(),
            job_type,
            description.trim(),
            deadline
        ],

    (error,result)=>{

        if (error){

        console.error("Error creating job posting:", error);

                            return res.status(500).json({
                                message: "Could not create job posting due to database error."
                            });
                        }


             else {
                console.log("New job posting created!");
                console.log("Job ID:", result.insertId);
                console.log("Title:", title);

                return res.status(201).json({
                    message: "Job posting created successfully.",
                    jobID: result.insertId
                });
            }
        }
    );
});




// Archiving preserves the job row and its applications. Only its owner may archive it.
app.put("/api/jobs/:id/archive", (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not logged in." });
    if (req.session.role !== "employer") return res.status(403).json({ message: "Only employers can archive postings." });
    const id = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
        return res.status(400).json({ message: "Invalid posting ID." });
    }
    // COALESCE keeps the original archive date when the same request is repeated.
    db.query(`UPDATE jobs SET archived_at = COALESCE(archived_at, CURRENT_TIMESTAMP)
        WHERE id = ? AND employer_id = ?`, [id, req.session.userId], (error, result) => {
        if (error) return res.status(500).json({ message: "Could not archive posting." });
        if (!result.affectedRows) return res.status(404).json({ message: "Posting not found." });
        return res.json({ message: "Posting archived successfully.", jobID: id });
    });
});

// Reopening preserves applications and never bypasses an expired deadline.
app.put("/api/jobs/:id/reopen", (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not logged in." });
    if (req.session.role !== "employer") return res.status(403).json({ message: "Only employers can reopen postings." });
    const id = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
        return res.status(400).json({ message: "Invalid posting ID." });
    }
    const owner = [id, req.session.userId];
    db.query("SELECT id FROM jobs WHERE id = ? AND employer_id = ?", owner, (error, rows) => {
        if (error) return res.status(500).json({ message: "Could not reopen posting." });
        if (!rows.length) return res.status(404).json({ message: "Posting not found." });
        // Check the deadline in the write itself, including concurrent deadline edits.
        db.query(`UPDATE jobs SET archived_at = NULL WHERE id = ? AND employer_id = ?
            AND (deadline_at IS NULL OR deadline_at > UTC_TIMESTAMP())`, owner, (error, result) => {
            if (error) return res.status(500).json({ message: "Could not reopen posting." });
            if (!result.affectedRows) return res.status(409).json({ message: "Posting could not be reopened. Update or remove an expired deadline, refresh, and try again." });
            return res.json({ message: "Posting reopened successfully.", jobID: id });
        });
    });
});

// Update only editable posting fields; ownership is enforced in both queries.
app.put("/api/jobs/:id", (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: "Not logged in." });
    if (req.session.role !== "employer") return res.status(403).json({ message: "Only employers can edit postings." });
    const id = Number(req.params.id);
    if (!/^[1-9]\d*$/.test(req.params.id) || !Number.isSafeInteger(id)) {
        return res.status(400).json({ message: "Invalid posting ID." });
    }
    const fields = ["title", "company", "location", "category", "job_type", "description"];
    const values = fields.map(field => req.body?.[field]);
    if (values.some(value => typeof value !== "string" || !value.trim())) {
        return res.status(400).json({ message: "All posting fields are required." });
    }
    const trimmed = values.map(value => value.trim());
    if (trimmed.slice(0, 3).some(value => value.length > 255) || trimmed[3].length > 100 ||
        Buffer.byteLength(trimmed[5], "utf8") > 65535 ||
        !["Full-time", "Part-time", "Contract", "Internship"].includes(trimmed[4])) {
        return res.status(400).json({ message: "Invalid posting fields or job type." });
    }
    // Omitted deadline preserves the saved value; explicit blank removes it.
    const changeDeadline = Object.hasOwn(req.body, "application_deadline");
    let deadline = null;
    try { if (changeDeadline) deadline = parseDeadline(req.body.application_deadline); }
    catch (error) { return res.status(400).json({ message: error.message }); }
    const owner = req.session.userId;
    db.query("SELECT id FROM jobs WHERE id = ? AND employer_id = ?", [id, owner], (error, rows) => {
        if (error) return res.status(500).json({ message: "Could not load posting." });
        if (!rows.length) return res.status(404).json({ message: "Posting not found." });
        db.query(`UPDATE jobs SET title = ?, company = ?, location = ?, category = ?, job_type = ?, description = ?,
            deadline_at = CASE WHEN ? THEN ? ELSE deadline_at END
            WHERE id = ? AND employer_id = ?`, [...trimmed, changeDeadline, deadline, id, owner], (updateError, result) => {
            if (updateError) return res.status(500).json({ message: "Could not save posting." });
            if (!result.affectedRows) return res.status(404).json({ message: "Posting not found." });
            return res.json({ message: "Posting updated successfully.", jobID: id });
        });
    });
});

const APPLICATION_STATUSES = [
    "Applied",
    "Under Review",
    "Interview",
    "Offered",
    "Rejected"
];

app.get("/api/external-jobs", async (req, res) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({ message: "Please log in first." });
    }
    const stripHtml = (html) => String(html || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 800);
    const fetchJson = async (url) => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 10000);
        try {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return await response.json();
        } finally {
            clearTimeout(timer);
        }
    };

    try {
        const [remotiveRes, arbeitnowRes] = await Promise.allSettled([
            fetchJson("https://remotive.com/api/remote-jobs?limit=8"),
            fetchJson("https://www.arbeitnow.com/api/job-board-api")
        ]);

        const jobs = [];
        if (remotiveRes.status === "fulfilled" && Array.isArray(remotiveRes.value?.jobs)) {
            remotiveRes.value.jobs.slice(0, 8).forEach((job, idx) => {
                jobs.push({
                    id: 1000000 + idx,
                    title: job.title || "Untitled Role",
                    company_name: job.company_name || "Company",
                    location: job.candidate_required_location || "Remote",
                    category: job.category || "General",
                    job_type: (job.job_type || "Full-time").replace(/_/g, "-"),
                    description: stripHtml(job.description),
                    created_at: job.publication_date || new Date().toISOString(),
                    externalUrl: job.url || "",
                    isExternal: true
                });
            });
        }
        if (arbeitnowRes.status === "fulfilled" && Array.isArray(arbeitnowRes.value?.data)) {
            arbeitnowRes.value.data.slice(0, 8).forEach((job, idx) => {
                jobs.push({
                    id: 2000000 + idx,
                    title: job.title || "Untitled Role",
                    company_name: job.company_name || "Company",
                    location: job.remote ? "Remote" : (job.location || "Not listed"),
                    category: (Array.isArray(job.tags) && job.tags[0]) || "General",
                    job_type: (Array.isArray(job.job_types) && job.job_types[0]) || "Full-time",
                    description: stripHtml(job.description),
                    created_at: job.created_at ? new Date(job.created_at * 1000).toISOString() : new Date().toISOString(),
                    externalUrl: job.url || "",
                    isExternal: true
                });
            });
        }

        if (jobs.length === 0 && remotiveRes.status === "rejected" && arbeitnowRes.status === "rejected") {
            return res.status(502).json({ message: "Could not reach online job boards right now." });
        }
        res.json(jobs);
    } catch (error) {
        console.error("External jobs fetch error:", error.message);
        res.status(502).json({ message: "Could not load online jobs right now." });
    }
});

app.get("/api/jobs", (req, res) => {

    const search = typeof req.query.q === "string"
        ? req.query.q.trim()
        : "";
    const like = `%${search.replace(/[%_]/g, "")}%`;

    const sql = `
        SELECT
            jobs.id,
            jobs.title,
            jobs.location,
            jobs.category,
            jobs.job_type,
            jobs.description,
            jobs.created_at,
            jobs.company AS company_name
        FROM jobs
        -- Archived jobs stay in the database but disappear from seeker search.
        WHERE jobs.archived_at IS NULL
            AND (jobs.deadline_at IS NULL OR jobs.deadline_at > UTC_TIMESTAMP()) AND (
                ? = ''
                OR jobs.title LIKE ?
                OR jobs.location LIKE ?
                OR jobs.job_type LIKE ?
                OR jobs.description LIKE ?
                OR jobs.company LIKE ?
                OR jobs.category LIKE ?
            )
        ORDER BY jobs.created_at DESC
    `;

    db.query(
        sql,
        [search, like, like, like, like, like, like],
        (error, results) => {

            if (error) {
                console.error("Job list error:", error);

                return res.status(500).json({
                    message: "Could not load jobs."
                });
            }

            res.json(results);
        }
    );
});

app.get("/api/employer/jobs", (req, res) => {

    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    if (req.session.role !== "employer") {
        return res.status(403).json({
            message: "Only employers can view their job postings."
        });
    }

    // Include every editable field so the posting form can restore the saved values.
    const sql = `
        SELECT id, title, company, location, category, job_type, description, archived_at,
            DATE_FORMAT(deadline_at, '%Y-%m-%dT%H:%i:%sZ') AS deadline_at,
            CASE WHEN archived_at IS NULL AND (deadline_at IS NULL OR deadline_at > UTC_TIMESTAMP()) THEN 'open' ELSE 'archived' END AS status, created_at
        FROM jobs
        WHERE employer_id = ?
        ORDER BY created_at DESC
    `;

    db.query(sql, [req.session.userId], (error, results) => {

        if (error) {
            console.error("Employer job list error:", error);

            return res.status(500).json({
                message: "Could not load your job postings."
            });
        }

        res.json(results);
    });
});

app.get("/api/jobs/:id", (req, res) => {

    const jobId = Number(req.params.id);

    if (!Number.isInteger(jobId) || jobId <= 0) {
        return res.status(400).json({
            message: "A valid job is required."
        });
    }

    const sql = `
        SELECT
            jobs.id,
            jobs.title,
            jobs.location,
            jobs.job_type,
            jobs.description,
            DATE_FORMAT(jobs.deadline_at, '%Y-%m-%dT%H:%i:%sZ') AS deadline_at,
            CASE WHEN jobs.archived_at IS NULL AND (jobs.deadline_at IS NULL OR jobs.deadline_at > UTC_TIMESTAMP()) THEN 'open' ELSE 'archived' END AS status,
            jobs.created_at,
            jobs.company AS company_name
        FROM jobs
        WHERE jobs.id = ?
    `;

    db.query(sql, [jobId], (error, results) => {

        if (error) {
            console.error("Job detail error:", error);

            return res.status(500).json({
                message: "Could not load that job."
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                message: "That job posting could not be found."
            });
        }

        const job = results[0];

        if (req.session.role !== "job_seeker") {
            return res.json({
                ...job,
                alreadyApplied: false,
                applicationStatus: null
            });
        }

        const applicationSql = `
            SELECT id, status
            FROM applications
            WHERE job_id = ? AND job_seeker_id = ?
        `;

        db.query(
            applicationSql,
            [jobId, req.session.userId],
            (applicationError, applications) => {

                if (applicationError) {
                    console.error(
                        "Application lookup error:",
                        applicationError
                    );

                    return res.status(500).json({
                        message: "Could not load that job."
                    });
                }

                const existingApplication = applications[0] || null;

                res.json({
                    ...job,
                    alreadyApplied: Boolean(existingApplication),
                    applicationStatus: existingApplication
                        ? existingApplication.status
                        : null
                });
            }
        );
    });
});

app.post("/api/applications", handleApplicationUploads, async (req, res) => {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const uploadedResume = req.files?.resume?.[0];
    const uploadedCoverLetter = req.files?.coverLetter?.[0];
    let unattachedFiles = [uploadedResume?.path, uploadedCoverLetter?.path].filter(Boolean);
    let unattachedPrivateFiles = [];
    const discardUnattachedFiles = async () => {
        unattachedFiles.forEach((filePath) => {
            fs.unlink(filePath, (error) => {
                if (error) console.error("Could not remove unused application document:", error);
            });
        });
        unattachedFiles = [];
        await Promise.all(unattachedPrivateFiles.map(async (fileName) => {
            try {
                if (isCloudFile(fileName)) {
                    await cloudFiles().remove(fileName).catch(() => console.error("Unused cloud attachment needs cleanup."));
                } else removeStoredResume(fileName, APPLICATION_RESUME_DIR);
            } catch (error) {
                console.error("Could not remove unused private application document:", error);
            }
        }));
        unattachedPrivateFiles = [];
    };

    if (!req.session.userId) {
        await discardUnattachedFiles();
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    if (req.session.role !== "job_seeker") {
        await discardUnattachedFiles();
        return res.status(403).json({
            message: "Only job seekers can apply for jobs."
        });
    }

    const jobId = Number(body.jobId);
    const coverNote = typeof body.coverNote === "string"
        ? body.coverNote.trim()
        : "";
    const applicationFields = {
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email,
        phone: body.phone,
        address: body.address,
        postalCode: body.postalCode,
        linkedinUrl: body.linkedinUrl,
        portfolioUrl: body.portfolioUrl,
        workAuthorization: body.workAuthorization,
        availabilityDate: body.availabilityDate,
        salaryMin: body.salaryMin,
        salaryMax: body.salaryMax,
        relevantExperience: body.relevantExperience
    };
    const fieldLimits = {
        firstName: 100,
        lastName: 100,
        email: 255,
        phone: 20,
        address: 255,
        postalCode: 20,
        linkedinUrl: 500,
        portfolioUrl: 500,
        workAuthorization: 40,
        availabilityDate: 10,
        salaryMin: 16,
        salaryMax: 16,
        relevantExperience: 5000
    };

    for (const [field, value] of Object.entries(applicationFields)) {
        if (typeof value !== "string" || value.trim().length > fieldLimits[field]) {
            await discardUnattachedFiles();
            return res.status(400).json({ message: `Please check the ${field} field.` });
        }
        applicationFields[field] = value.trim();
    }

    if (!applicationFields.firstName || !applicationFields.lastName
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(applicationFields.email)) {
        await discardUnattachedFiles();
        return res.status(400).json({
            message: "First name, last name, and a valid email address are required."
        });
    }
    if (applicationFields.workAuthorization
        && !["authorized_no_sponsorship", "authorized_sponsorship", "not_authorized"]
            .includes(applicationFields.workAuthorization)) {
        await discardUnattachedFiles();
        return res.status(400).json({ message: "Choose a valid work authorization option." });
    }

    for (const field of ["linkedinUrl", "portfolioUrl"]) {
        if (applicationFields[field]) {
            let url;
            try {
                url = new URL(applicationFields[field]);
            } catch {
                await discardUnattachedFiles();
                return res.status(400).json({ message: `Enter a valid ${field === "linkedinUrl" ? "LinkedIn" : "portfolio"} URL.` });
            }
            if (!["http:", "https:"].includes(url.protocol)) {
                await discardUnattachedFiles();
                return res.status(400).json({ message: "Professional links must use HTTP or HTTPS." });
            }
        }
    }

    if (applicationFields.availabilityDate) {
        const parsedDate = new Date(`${applicationFields.availabilityDate}T00:00:00.000Z`);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(applicationFields.availabilityDate)
            || Number.isNaN(parsedDate.getTime())
            || parsedDate.toISOString().slice(0, 10) !== applicationFields.availabilityDate) {
            await discardUnattachedFiles();
            return res.status(400).json({ message: "Enter a valid earliest start date." });
        }
    }

    const salaryPattern = /^\d{1,10}(?:\.\d{1,2})?$/;
    const hasSalaryMin = Boolean(applicationFields.salaryMin);
    const hasSalaryMax = Boolean(applicationFields.salaryMax);
    if (hasSalaryMin !== hasSalaryMax
        || (hasSalaryMin && (!salaryPattern.test(applicationFields.salaryMin)
            || !salaryPattern.test(applicationFields.salaryMax)
            || Number(applicationFields.salaryMin) > Number(applicationFields.salaryMax)))) {
        await discardUnattachedFiles();
        return res.status(400).json({
            message: "Enter a valid salary range with a minimum no greater than the maximum."
        });
    }

    if (!Number.isInteger(jobId) || jobId <= 0) {
        await discardUnattachedFiles();
        return res.status(400).json({
            message: "A valid job is required."
        });
    }

    if (coverNote.length > 2000) {
        await discardUnattachedFiles();
        return res.status(400).json({
            message: "The note must be 2000 characters or fewer."
        });
    }

    const resumeChoice = body.resumeChoice || "profile";
    if (!["profile", "upload"].includes(resumeChoice)) {
        await discardUnattachedFiles();
        return res.status(400).json({ message: "Choose a valid resume option." });
    }
    if (resumeChoice === "upload") {
        const extension = uploadedResume && path.extname(uploadedResume.originalname).toLowerCase();
        if (!uploadedResume || ![".pdf", ".doc", ".docx"].includes(extension)) {
            await discardUnattachedFiles();
            return res.status(400).json({ message: "Please upload a PDF, DOC, or DOCX resume." });
        }
    } else if (uploadedResume) {
        await discardUnattachedFiles();
        return res.status(400).json({
            message: "An uploaded file does not match the selected resume option."
        });
    }
    if (uploadedCoverLetter
        && ![".pdf", ".doc", ".docx"].includes(path.extname(uploadedCoverLetter.originalname).toLowerCase())) {
        await discardUnattachedFiles();
        return res.status(400).json({ message: "Additional documents must be PDF, DOC, or DOCX files." });
    }

    // Check availability on the server even if the seeker still has an old page open.
    const jobSql = `
    SELECT id, archived_at,
           (deadline_at IS NOT NULL AND deadline_at <= UTC_TIMESTAMP()) AS deadline_passed,
           employer_id, title
    FROM jobs
    WHERE id = ?
`;

    db.query(jobSql, [jobId], async (jobError, jobs) => {
        if (jobError) {
            console.error("Job lookup error:", jobError);
            await discardUnattachedFiles();
            return res.status(500).json({
                message: "Could not submit application."
            });
        }

        if (jobs.length === 0) {
            await discardUnattachedFiles();
            return res.status(404).json({
                message: "That job posting could not be found."
            });
        }

        const createApplication = (snapshot, coverLetterPath) => {
            if (snapshot.file && !unattachedPrivateFiles.includes(snapshot.file)) {
                unattachedPrivateFiles.push(snapshot.file);
            }
            if (coverLetterPath && !unattachedPrivateFiles.includes(coverLetterPath)) {
                unattachedPrivateFiles.push(coverLetterPath);
            }

            const insertSql = `
                INSERT INTO applications (
                    job_id, job_seeker_id, cover_note, cover_letter_path,
                    first_name, last_name, email, phone, address, postal_code,
                    linkedin_url, portfolio_url, work_authorization, availability_date,
                    salary_min, salary_max, salary_currency, relevant_experience,
                    submitted_resume_file, submitted_resume_original_name
                )
                SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'CAD', ?, ?, ?
                FROM jobs
                WHERE id = ? AND archived_at IS NULL
                    AND (deadline_at IS NULL OR deadline_at > UTC_TIMESTAMP())
            `;

            db.query(
                insertSql,
                [
                    jobId,
                    req.session.userId,
                    coverNote || null,
                    coverLetterPath,
                    applicationFields.firstName,
                    applicationFields.lastName,
                    applicationFields.email,
                    applicationFields.phone || null,
                    applicationFields.address || null,
                    applicationFields.postalCode || null,
                    applicationFields.linkedinUrl || null,
                    applicationFields.portfolioUrl || null,
                    applicationFields.workAuthorization || null,
                    applicationFields.availabilityDate || null,
                    hasSalaryMin ? Number(applicationFields.salaryMin) : null,
                    hasSalaryMax ? Number(applicationFields.salaryMax) : null,
                    applicationFields.relevantExperience || null,
                    snapshot.file,
                    snapshot.originalName,
                    jobId
                ],
                async (insertError, result) => {
                    if (insertError) {
                        await discardUnattachedFiles();
                        if (insertError.code === "ER_DUP_ENTRY") {
                            return res.status(409).json({
                                message: "You have already applied to this job."
                            });
                        }

                        console.error("Application insert error:", insertError);
                        return res.status(500).json({
                            message: "Could not submit application."
                        });
                    }

                    if (!result.affectedRows) {
                        await discardUnattachedFiles();
                        return res.status(409).json({
                            code: "POSTING_UNAVAILABLE",
                            message: "This posting is no longer available for applications."
                        });
                    }

                    // Notify recruiter about the new application (Event 1)
createNotification(db, {
    userId: jobs[0].employer_id,
    type: "new_application",
    title: "New Application Received",
    message: `A candidate submitted an application for "${jobs[0].title}".`,
    link: `employer-applicants.html?job_id=${jobId}`
}).catch(() => {});

                    unattachedFiles = [];
                    unattachedPrivateFiles = [];
                    res.status(201).json({
                        message: "Application submitted successfully.",
                        application: {
                            id: result.insertId,
                            jobId: jobId,
                            status: "Applied",
                            coverNote: coverNote || null,
                            hasSubmittedResume: Boolean(snapshot.file),
                            submittedResumeName: snapshot.originalName
                        }
                    });
                }
            );
        };

        if (jobs[0].archived_at || jobs[0].deadline_passed) {
            await discardUnattachedFiles();
            return res.status(409).json({
                code: "POSTING_UNAVAILABLE",
                message: "This posting is archived or its deadline has passed and no longer accepts applications."
            });
        }

        let coverLetterPath = null;
        if (uploadedCoverLetter) {
            try {
                const storedCoverLetter = cloudEnabled() ? { file: await cloudFiles().put(uploadedCoverLetter.buffer, uploadedCoverLetter.originalname, "applications"), originalName: uploadedCoverLetter.originalname } : storeUploadedFile({
                    sourcePath: uploadedCoverLetter.path,
                    destinationRoot: APPLICATION_RESUME_DIR,
                    originalName: uploadedCoverLetter.originalname
                });
                coverLetterPath = storedCoverLetter.file;
                unattachedPrivateFiles.push(coverLetterPath);
                unattachedFiles = unattachedFiles.filter((filePath) => filePath !== uploadedCoverLetter.path);
            } catch (storageError) {
                console.error("Additional document storage error:", storageError);
                await discardUnattachedFiles();
                return res.status(500).json({
                    message: "Could not attach the additional document."
                });
            }
        }

        if (resumeChoice === "upload") {
            let snapshot;
            try {
                snapshot = cloudEnabled() ? { file: await cloudFiles().put(uploadedResume.buffer, uploadedResume.originalname, "applications"), originalName: uploadedResume.originalname } : storeUploadedFile({
                    sourcePath: uploadedResume.path,
                    destinationRoot: APPLICATION_RESUME_DIR,
                    originalName: uploadedResume.originalname
                });
            } catch (snapshotError) {
                console.error("Uploaded resume storage error:", snapshotError);
                await discardUnattachedFiles();
                return res.status(500).json({
                    message: "Could not attach your resume."
                });
            }
            unattachedPrivateFiles.push(snapshot.file);
            unattachedFiles = unattachedFiles.filter((filePath) => filePath !== uploadedResume.path);
            return createApplication(snapshot, coverLetterPath);
        }

        db.query(
            "SELECT resume_path FROM job_seeker_profiles WHERE user_id = ?",
            [req.session.userId],
            async (resumeError, profiles) => {

                if (resumeError) {
                    console.error("Resume lookup error:", resumeError);
                    await discardUnattachedFiles();

                    return res.status(500).json({
                        message: "Could not submit application."
                    });
                }

                let snapshot;

                try {
                    const reference = profiles[0]?.resume_path;
                    snapshot = isCloudFile(reference) ? await cloudFiles().snapshot(reference)
                        : cloudEnabled() && reference ? { missing: true } : snapshotProfileResume({
                        sourceRelativePath: profiles[0] && profiles[0].resume_path,
                        sourceRoot: PUBLIC_DIR,
                        destinationRoot: APPLICATION_RESUME_DIR
                    });
                } catch (snapshotError) {
                    console.error("Resume snapshot error:", snapshotError);
                    await discardUnattachedFiles();
                    return res.status(500).json({
                        message: "Could not submit application."
                    });
                }

                if (snapshot.missing) {
                    await discardUnattachedFiles();
                    return res.status(400).json({
                        message: "Your profile resume could not be found. Upload it again or choose a file."
                    });
                }

                return createApplication(snapshot, coverLetterPath);
            }
        );
    });
});

app.get("/api/applications/mine", (req, res) => {

    const denied = authorizeSeeker(req.session);

    if (denied) {
        return res.status(denied.status).json({
            message: denied.message
        });
    }

    db.query(SEEKER_LIST_SQL, [req.session.userId], (error, results) => {

        if (error) {
            console.error("Application list error:", error);

            return res.status(500).json({
                message: "Could not load your applications."
            });
        }

        const visible = selectVisibleApplications(req.session, results);

        if (visible.error) {
            return res.status(visible.error.status).json({
                message: visible.error.message
            });
        }

        res.json(visible.applications);
    });
});

app.get("/api/applications/mine/analytics", (req, res) => {

    const denied = authorizeSeeker(req.session);

    if (denied) {
        return res.status(denied.status).json({
            message: denied.message
        });
    }

    db.query(SEEKER_LIST_SQL, [req.session.userId], (error, results) => {

        if (error) {
            console.error("Application analytics error:", error);

            return res.status(500).json({
                message: "Could not load your applications."
            });
        }

        const visible = selectVisibleApplications(req.session, results);

        if (visible.error) {
            return res.status(visible.error.status).json({
                message: visible.error.message
            });
        }

        res.json(summarizeApplications(visible.applications));
    });
});

app.get("/api/applications/:id", (req, res) => {

    const denied = authorizeSeeker(req.session);

    if (denied) {
        return res.status(denied.status).json({
            message: denied.message
        });
    }

    const applicationId = Number(req.params.id);

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "A valid application is required."
        });
    }

    db.query(
        SEEKER_DETAIL_SQL,
        [applicationId, req.session.userId],
        (error, results) => {

            if (error) {
                console.error("Application detail error:", error);

                return res.status(500).json({
                    message: "Could not load that application."
                });
            }

            const visible = selectVisibleApplication(req.session, results[0] || null);

            if (visible.error) {
                return res.status(visible.error.status).json({
                    message: visible.error.message
                });
            }

            res.json(visible.application);
        }
    );
});

// Only call after checking application ownership. Client-supplied keys are never used.
async function sendCloudDocument(res, reference, name) {
    if (!reference.startsWith('r2/applications/')) return res.sendStatus(404);
    try {
        res.set('Cache-Control', 'private, no-store');
        return res.redirect(await cloudFiles().url(reference, name));
    } catch { return res.status(503).json({ message: 'Could not open that document. Please try again.' }); }
}

function sendSubmittedResume(req, res, sql, params, audience) {
    db.query(sql, params, async (error, results) => {

        if (error) {
            console.error("Submitted resume lookup error:", error);

            return res.status(500).json({
                message: "Could not open that resume."
            });
        }

        const row = results[0] || null;
        const denied = canDownloadSubmittedResume(req.session, row, audience);

        if (denied) {
            return res.status(denied.status).json({
                message: denied.message
            });
        }

        if (isCloudFile(row.submitted_resume_file)) return sendCloudDocument(res, row.submitted_resume_file, row.submitted_resume_original_name);
        const filePath = resolveStoredResume(row.submitted_resume_file, APPLICATION_RESUME_DIR);

        if (!filePath) {
            return res.status(404).json({
                message: "The submitted resume file is no longer available."
            });
        }

        res.set("Cache-Control", "private, no-store");
        // The resolver already validated this file. Anchor downloads to its
        // directory so a hidden parent checkout folder is not treated as a file.
        res.download(path.basename(filePath), row.submitted_resume_original_name || "resume", {
            root: path.dirname(filePath)
        });
    });
}

app.get("/api/applications/:id/resume", (req, res) => {

    const denied = authorizeSeeker(req.session);

    if (denied) {
        return res.status(denied.status).json({
            message: denied.message
        });
    }

    const applicationId = Number(req.params.id);

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "A valid application is required."
        });
    }

    sendSubmittedResume(
        req,
        res,
        SEEKER_RESUME_SQL,
        [applicationId, req.session.userId],
        "seeker"
    );
});

app.get("/api/employer/applications", (req, res) => {

    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    if (req.session.role !== "employer") {
        return res.status(403).json({
            message: "Only employers can view applicants."
        });
    }

    db.query(EMPLOYER_LIST_SQL, [req.session.userId], (error, results) => {

        if (error) {
            console.error("Employer application list error:", error);

            return res.status(500).json({
                message: "Could not load applicants."
            });
        }

        // Resume file keys stay on the server. Angelina's review page can use
        // has_submitted_resume and GET /api/employer/applications/:id/resume.
        res.json(results.map(presentEmployerApplication));
    });
});

app.get("/api/employer/applications/:id/resume", (req, res) => {

    const denied = authorizeEmployer(req.session);

    if (denied) {
        return res.status(denied.status).json({
            message: denied.message
        });
    }

    const applicationId = Number(req.params.id);

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "A valid application is required."
        });
    }

    sendSubmittedResume(
        req,
        res,
        EMPLOYER_RESUME_SQL,
        [applicationId, req.session.userId],
        "employer"
    );
});

app.get("/api/employer/applications/:id/additional-document", (req, res) => {
    const denied = authorizeEmployer(req.session);

    if (denied) {
        return res.status(denied.status).json({
            message: denied.message
        });
    }

    const applicationId = Number(req.params.id);
    if (!Number.isInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "A valid application is required."
        });
    }

    db.query(
        EMPLOYER_ADDITIONAL_DOCUMENT_SQL,
        [applicationId, req.session.userId],
        (error, results) => {
            if (error) {
                console.error("Additional application document lookup error:", error);
                return res.status(500).json({
                    message: "Could not open that additional document."
                });
            }

            const row = results[0] || null;
            const accessError = canDownloadEmployerAdditionalDocument(req.session, row);
            if (accessError) {
                return res.status(accessError.status).json({
                    message: accessError.message
                });
            }

            if (isCloudFile(row.cover_letter_path)) return sendCloudDocument(res, row.cover_letter_path);
            const filePath = resolveStoredApplicationDocument(
                row.cover_letter_path,
                APPLICATION_RESUME_DIR,
                PUBLIC_DIR
            );
            if (!filePath) {
                return res.status(404).json({
                    message: "The additional document is no longer available."
                });
            }

            const fileName = path.basename(row.cover_letter_path)
                .replace(/^\d+-[0-9a-f]{16}-/i, "")
                .replace(/^\d+-/, "") || "additional-document";
            res.set("Cache-Control", "private, no-store");
            res.download(path.basename(filePath), fileName, { root: path.dirname(filePath) });
        }
    );
});

app.put("/api/employer/applications/:id", (req, res) => {

    if (!req.session.userId) {
        return res.status(401).json({
            message: "Not logged in."
        });
    }

    if (req.session.role !== "employer") {
        return res.status(403).json({
            message: "Only employers can update application status."
        });
    }

    const applicationId = Number(req.params.id);
    const status = req.body.status;

    if (!Number.isInteger(applicationId) || applicationId <= 0) {
        return res.status(400).json({
            message: "A valid application is required."
        });
    }

    if (!APPLICATION_STATUSES.includes(status)) {
        return res.status(400).json({
            message: "Status must be Applied, Under Review, Interview, Offered, or Rejected."
        });
    }

    const ownershipSql = `
        SELECT applications.id, applications.job_seeker_id, jobs.id AS job_id, jobs.title, jobs.company
        FROM applications
        JOIN jobs
            ON applications.job_id = jobs.id
        WHERE applications.id = ?
            AND jobs.employer_id = ?
    `;

    db.query(
        ownershipSql,
        [applicationId, req.session.userId],
        (ownershipError, owned) => {

            if (ownershipError) {
                console.error("Application ownership error:", ownershipError);

                return res.status(500).json({
                    message: "Could not update application status."
                });
            }

            if (owned.length === 0) {
                return res.status(404).json({
                    message: "That application could not be found."
                });
            }

            const updateSql = `
                UPDATE applications
                SET status = ?
                WHERE id = ?
            `;

            db.query(
                updateSql,
                [status, applicationId],
                (updateError) => {

                    if (updateError) {
                        console.error("Application status error:", updateError);

                        return res.status(500).json({
                            message: "Could not update application status."
                        });
                    }

                    // Send notification to the job seeker
                    const seekerId = owned[0].job_seeker_id;
                    const jobTitle = owned[0].title || "Job Posting";
                    const companyName = owned[0].company || "Company";
                    const targetJobId = owned[0].job_id;

                    if (status === "Interview") {
                        // Event 3: Interview invitation -> seeker (links to job description page)
                        createNotification(db, {
                            userId: seekerId,
                            type: 'interview_invite',
                            title: 'Interview Invitation',
                            message: `🎉 Great news! You have been invited to an interview for ${jobTitle} at ${companyName}!`,
                            link: `job.html?id=${targetJobId}`
                        }).catch(() => {});
                    } else if (status === "Offered") {
                        // Job Offer -> seeker (links to job description page)
                        createNotification(db, {
                            userId: seekerId,
                            type: 'job_offer',
                            title: 'Job Offer Received!',
                            message: `🎊 Congratulations! You have received a job offer for ${jobTitle} at ${companyName}!`,
                            link: `job.html?id=${targetJobId}`
                        }).catch(() => {});
                    } else {
                        // Event 2: Status update -> seeker
                        createNotification(db, {
                            userId: seekerId,
                            type: 'status_update',
                            title: 'Application Status Updated',
                            message: `Your application for ${jobTitle} at ${companyName} was updated to "${status}".`,
                            link: `my-applications.html`
                        }).catch(() => {});
                    }

                    res.json({
                        message: "Application status updated.",
                        application: {
                            id: applicationId,
                            status: status
                        }
                    });
                }
            );
        }
    );
});

app.post("/api/logout", (req, res) => {

    req.session.destroy((error) => {

        if (error) {
            console.error("Logout error:", error);

            return res.status(500).json({
                message: "Could not log out."
            });
        }

        res.json({
            message: "Logout successful."
        });
    });

});

// Handle profile picture upload (Both Roles)
app.post('/api/profile/avatar', requireLogin, handleAvatarUpload, (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Please log in first.' });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });

    const table = req.session.role === 'employer' ? 'employer_profiles' : 'job_seeker_profiles';

    db.query(`SELECT profile_picture FROM ${table} WHERE user_id = ?`, [req.session.userId], (err, rows) => {
        const oldPicture = rows[0]?.profile_picture;
        const filePath = `uploads/${req.file.filename}`;
        db.query(`UPDATE ${table} SET profile_picture = ? WHERE user_id = ?`, [filePath, req.session.userId], (updateErr) => {
            if (updateErr) {
                // DB update failed: delete the newly uploaded file and keep the old picture
                fs.unlink(req.file.path, () => {});
                return res.status(500).json({ message: 'Error updating profile picture.' });
            }
            if (err) return res.status(500).json({ message: 'Error updating profile picture.' });
            if (oldPicture && oldPicture !== 'images/default.png') {
            fs.unlink(path.join('public', oldPicture), () => {});
            }
            res.json({ profile_picture: filePath });
        });
    });
});

// Delete profile picture (Both Roles)
app.delete('/api/profile/avatar', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Please log in first.' });

    const table = req.session.role === 'employer' ? 'employer_profiles' : 'job_seeker_profiles';

    db.query(`SELECT profile_picture FROM ${table} WHERE user_id = ?`, [req.session.userId], (err, rows) => {
        const oldPicture = rows[0]?.profile_picture;
        if (oldPicture && oldPicture !== 'images/default.png') {
            fs.unlink(path.join('public', oldPicture), () => {});
        }

        db.query(`UPDATE ${table} SET profile_picture = "images/default.png" WHERE user_id = ?`, [req.session.userId], (err) => {
            if (err) return res.status(500).json({ message: 'Error removing picture.' });
            res.json({ profile_picture: 'images/default.png' });
        });
    });
});

// Upload resume
app.post('/api/profile/resume', requireLogin, handleResumeUpload, (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Please log in first.' });
    if (!req.file) return res.status(400).json({ message: 'No file uploaded.' });

    // Delete old resume file if one exists
    db.query('SELECT resume_path FROM job_seeker_profiles WHERE user_id = ?', [req.session.userId], (err, rows) => {
        const oldResume = rows[0]?.resume_path;


        // Save new resume path to MySQL
        const filePath = req.file.filename;
        db.query(
            'UPDATE job_seeker_profiles SET resume_path = ? WHERE user_id = ?',
            [filePath, req.session.userId],
            (err) => {
                if (err) {
                    fs.unlink(req.file.path, () => {});
                    return res.status(500).json({ message: 'Error saving resume.' });
                }
                // Remove only the profile file. Submitted application copies live outside public/.
                if (oldResume) {
                unlinkProfileResume(oldResume);
                }

                res.json({ message: 'Resume uploaded successfully!', resume_path: filePath });
            }
        );
    });
});

// Delete resume
app.delete('/api/profile/resume', (req, res) => {
    if (!req.session.userId) return res.status(401).json({ message: 'Please log in first.' });

    db.query('SELECT resume_path FROM job_seeker_profiles WHERE user_id = ?', [req.session.userId], (err, rows) => {
        const resumePath = rows[0]?.resume_path;
        if (resumePath) {
            unlinkProfileResume(resumePath);
        }

        db.query('UPDATE job_seeker_profiles SET resume_path = NULL WHERE user_id = ?', [req.session.userId], (err) => {
            if (err) return res.status(500).json({ message: 'Error removing resume.' });
            res.json({ message: 'Resume removed successfully.' });
        });
    });
});

// Restrict candidate profile access to authorized employers only
app.get('/api/candidates/:id', (req, res) => {
    // 1. Must be logged in as an employer
    const denied = authorizeEmployer(req.session);
    if (denied) {
        return res.status(denied.status).json({ message: denied.message });
    }

    const candidateId = Number(req.params.id);
    if (!Number.isInteger(candidateId) || candidateId <= 0) {
        return res.status(400).json({ message: "Invalid candidate ID." });
    }

    // 2. Check relationship: did this candidate apply to any job owned by this employer?
    const relationshipSql = `
        SELECT 1 FROM applications a
        JOIN jobs j ON a.job_id = j.id
        WHERE a.job_seeker_id = ? AND j.employer_id = ?
        LIMIT 1
    `;

    db.query(relationshipSql, [candidateId, req.session.userId], (relErr, relRows) => {
        if (relErr) {
            return res.status(500).json({ message: "Database error checking authorization." });
        }
        if (!relRows.length) {
            return res.status(403).json({ message: "You are not authorized to view this candidate." });
        }

        // 3. Return only necessary info (omit resume_path to prevent file path leakage)
        const profileSql = `
            SELECT first_name, last_name, about, profile_picture
            FROM job_seeker_profiles
            WHERE user_id = ?
        `;
        db.query(profileSql, [candidateId], (err, rows) => {
            if (err || !rows.length) {
                return res.status(404).json({ message: "Candidate profile not found." });
            }
            res.json(rows[0]);
        });
    });
});
// ==========================================
// Notifications & Reminders API
// ==========================================
app.get("/api/notifications", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ message: "Not logged in." });
    }

    const userId = req.session.userId;

    // Check approaching deadlines if job seeker
    if (req.session.role === "job_seeker") {
        checkAndNotifyDeadlines(db, userId);
    }

    const sql = `
        SELECT id, type, title, message, link, is_read, created_at
        FROM notifications
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 25
    `;

    db.query(sql, [userId], (err, rows) => {
        if (err) {
            console.error("Fetch notifications error:", err);
            return res.status(500).json({ message: "Could not fetch notifications." });
        }

        const unreadCount = rows.filter(n => !n.is_read).length;
        res.json({
            notifications: rows,
            unreadCount: unreadCount
        });
    });
});

app.put("/api/notifications/:id/read", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ message: "Not logged in." });
    }

    const notificationId = Number(req.params.id);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
        return res.status(400).json({ message: "Invalid notification ID." });
    }

    const sql = `
        UPDATE notifications
        SET is_read = 1
        WHERE id = ? AND user_id = ?
    `;

    db.query(sql, [notificationId, req.session.userId], (err) => {
        if (err) {
            console.error("Mark notification read error:", err);
            return res.status(500).json({ message: "Could not update notification." });
        }
        res.json({ message: "Notification marked as read." });
    });
});

app.put("/api/notifications/read-all", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ message: "Not logged in." });
    }

    const sql = `
        UPDATE notifications
        SET is_read = 1
        WHERE user_id = ?
    `;

    db.query(sql, [req.session.userId], (err) => {
        if (err) {
            console.error("Mark all notifications read error:", err);
            return res.status(500).json({ message: "Could not mark notifications as read." });
        }
        res.json({ message: "All notifications marked as read." });
    });
});




// Start connections/listening only in the real app, not when API tests import it.
if (require.main === module && process.env.VERCEL !== "1") {
    const { pool: resumePool } = require("./db");
    async function closeConnections() {
        await Promise.allSettled([
            sessionResources.close(),
            resumePool.end(),
            new Promise(resolve => db.end(resolve))
        ]);
    }
    async function startupFailed() {
        console.error("Startup failed. Check database access and apply deployment/sessions.sql when using MySQL sessions.");
        process.exitCode = 1;
        await closeConnections();
    }
    db.connect(async (error) => {
        if (error) return startupFailed();
        try {
            await sessionResources.ready();
        } catch {
            return startupFailed();
        }
        console.log("Connected to MySQL database!");
        const stopDeadlineArchiver = startDeadlineArchiver(db);
        const server = app.listen(PORT, "0.0.0.0", () => {
            console.log(`CareerConnect listening on port ${PORT}`);
        });
        server.on("close", stopDeadlineArchiver);
        server.on("error", () => { stopDeadlineArchiver(); startupFailed(); });
        let stopping = false;
        function shutdown() {
            if (stopping) return;
            stopping = true;
            stopDeadlineArchiver();
            // Let in-flight requests finish before closing their DB connections.
            const deadline = setTimeout(() => process.exit(1), 10000);
            deadline.unref();
            server.close(async () => {
                await closeConnections();
                clearTimeout(deadline);
            });
        }
        process.once("SIGTERM", shutdown);
        process.once("SIGINT", shutdown);
    });
}

// Export the Express app for Jest and Supertest.
module.exports = app;

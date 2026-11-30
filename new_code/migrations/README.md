# Database migrations

`database.sql` is the starting schema. The migration
`001_add_applications_and_resume_path.sql` updates older local databases
that are missing the applications table or the resume_path column.
`002_link_submitted_application_resumes.sql` adds nullable columns that
store the private file name of the resume submitted with an application.
Each teammate maintains their own local database; GitHub shares schema changes,
not live records or credentials.

## Adding a change

1. Coordinate the next migration filename and execution order with the team.
   Use the next unused three-digit number for new migrations. Keep the existing two `004` files; apply `004_create_notifications.sql` before
   `004_optional_posting_deadlines.sql`, as listed above. Do not rename a
   migration that may already have been applied.
2. Begin with `USE recruiting_website;`, then write the required `ALTER TABLE`
   or `CREATE TABLE` statements. Preserve existing data.
3. Include the migration in the same pull request as the code that uses it.
   Describe the expected before/after schema and how you verified existing
   records still work. Test on a disposable local database first.
4. Once merged, keep the migration unchanged. Make corrections in a new file.

The salary filename is an example only; no salary change is required or included.

## Applying changes

For a new database, import `database.sql` once before applying the migrations.
It drops and recreates project tables, so do not use it on a database containing
data you need.

From the repository root, open MySQL using your local credentials:

```sh
mysql -u root -p
```

On a Mac using the official installer, use
`/usr/local/mysql/bin/mysql -u root -p` if `mysql` is not on your PATH.

At the mysql> prompt, apply pending migration files in the order listed below:

```sql
SOURCE new_code/migrations/001_add_applications_and_resume_path.sql;
SOURCE new_code/migrations/002_link_submitted_application_resumes.sql;
SOURCE new_code/migrations/003_archive_job_postings.sql;
SOURCE new_code/migrations/004_create_notifications.sql;
SOURCE new_code/migrations/004_optional_posting_deadlines.sql;
SOURCE new_code/migrations/005_job_seeker_match_profile.sql;
SOURCE new_code/migrations/006_deprecate_deadline.sql;
SOURCE new_code/migrations/007_add_resume_owner.sql;
```

Both 004 migrations are required. Apply 004_create_notifications.sql
before 004_optional_posting_deadlines.sql; apply 006_deprecate_deadline.sql
after them because it removes the older jobs.deadline column while preserving
jobs.deadline_at.
Keep a record of the migration filenames applied to each database. This project
does not have an automatic migration runner or migration history table. If a
migration fails, stop and inspect the database before retrying; earlier statements
in that file may already have succeeded.
For an existing database, do not import database.sql. Back up the database
first, then apply only the migrations that are still pending.

## Database permissions

The server and resume routes use shared settings from `new_code/server/db-config.js`.
Configure them with `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`.
Use an account with permission to create and alter tables when applying migrations.
Migration `006_deprecate_deadline.sql` also requires permission to drop a column.
The application account should have only the permissions needed for normal
database operations, including reading, inserting, updating, and deleting records.
## Backup and restore

Before upgrading a database with data, make a backup from the repository root:

```sh
mysqldump -u root -p recruiting_website > recruiting_website_backup.sql
```

To restore that backup if needed:

```sh
mysql -u root -p recruiting_website < recruiting_website_backup.sql
```

## Posting archiving (003)

Apply `003_archive_job_postings.sql` once before running the archive-enabled server.
It adds a nullable `jobs.archived_at` timestamp and preserves existing jobs and applications.
Do not rerun the starting schema on an existing database.

```sql
SOURCE new_code/migrations/003_archive_job_postings.sql;
```

Archived postings remain in the employer list and existing application views. Seeker
search excludes them, and the application endpoint rejects new submissions. Direct
job details report `status: archived` so a saved link can explain availability.

## Notification and Reminder System (004)

Apply `004_create_notifications.sql` to support the notification bell and reminder features:

```sql
SOURCE new_code/migrations/004_create_notifications.sql;
```

It creates the `notifications` table (storing user-specific notifications for new applications, status updates, interview invitations, and deadline reminders) and safely adds an optional `deadline` column to `jobs`. Existing tables and data are fully preserved.
## Optional deadlines (004)

`004_optional_posting_deadlines.sql` adds nullable `jobs.deadline_at` and its index.
Apply once after 003, before starting the deadline-enabled server. Existing rows
get NULL (no deadline). 

The API accepts `application_deadline` as YYYY-MM-DD, blank, or null. Dates close
at the start of the next day in America/Toronto, converted to a UTC instant.
Create defaults to no deadline; edit omission preserves the deadline and explicit
blank/null removes it. Expired jobs reject applications and are excluded from search
even before an archive worker runs. API deadline_at values are ISO UTC strings.
Notification code can use that timestamp without guessing the timezone.

## AI job matching profile (005)

`005_job_seeker_match_profile.sql` adds `job_seeker_match_profile` for education,
experience, and job-search preferences. Skills, about, location, and the resume
stay on the existing profile tables. Apply once. Existing users and jobs are
unchanged. 

```sql
SOURCE new_code/migrations/005_job_seeker_match_profile.sql;
```

The running server archives expired postings at startup and every 60 seconds.
Search and application inserts enforce the UTC deadline immediately, independently
of the worker. Archived postings are not reopened by changing or removing a deadline.
The worker retains original archive dates and all existing applications.

## Deprecate deadline database column (006)

`006_deprecate_deadline.sql` removes the unused `jobs.deadline` column added by `004`.
The server uses `jobs.deadline_at` exclusively; `deadline` was never read or written
in active code. Existing jobs and their deadline_at values are preserved.

## Resume ownership (007)

`007_add_resume_owner.sql` adds a nullable `user_id` column to the `resumes` table
and links it to `users(id)` with `ON DELETE CASCADE`. Existing resume records are
preserved with `user_id = NULL`. Orphaned records (NULL owner) are excluded from
all application queries. Apply once after 006.

```sql
SOURCE new_code/migrations/007_add_resume_owner.sql;
```
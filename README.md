# PINDOUBLE Revenue System

Revenue dashboard and sales API backed by a SQLite star/snowflake warehouse.

## Run locally

Use Node.js 18 or newer. Install dependencies from the repository root, then configure the first administrator in PowerShell before starting the services:

```powershell
npm install
npm --prefix frontend install
npm --prefix backend install
$env:PINDOUBLE_ADMIN_EMAIL = "admin@example.com"
$env:PINDOUBLE_ADMIN_PASSWORD = "use-a-unique-password-of-at-least-12-characters"
npm run dev
```

Open `http://localhost:5173`. The bootstrap credentials create the first administrator only when the user table is empty. The password is hashed using scrypt and is never stored in plaintext. Keep the bootstrap password private; changing those environment variables does not reset an existing account.

If a database has already been initialized without an admin, set both variables and restart the backend to create the first account. User accounts created by an administrator can use the Admin or Staff role.

## Authentication and audit

- Business API routes require a valid session cookie. The health endpoint remains public.
- Sessions use random, opaque, HTTP-only, same-site cookies and expire after eight hours.
- Admins can create accounts and view sign-in, user-creation, and sale audit events.
- Staff accounts can use the dashboard and record sales, but cannot access user management or audit history.
- Signed-in users can change their password; active sessions are revoked after a password change.
- Passwords must be at least 12 characters. Login attempts are temporarily rate-limited after repeated failures.

The SQLite database defaults to `database/erp_revenue.db`. Set `PINDOUBLE_DB_PATH` to use another database file. Auth tables are created through an idempotent migration at backend startup.

The app is not yet a full ERP: product/inventory management, customer management, purchasing, password reset, and account deactivation are not included in this phase.
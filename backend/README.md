# Habbaty backend

This workspace contains two equivalent PHP API implementations:

- `laravel/` — Laravel API
- `cakephp/` — CakePHP API

Both use the MySQL schema in `database/schema.sql`. Use one API server at a time
against the shared database.

## Start local services

From `backend/`:

```sh
docker compose up -d
```

MySQL is available on `127.0.0.1:3307`; phpMyAdmin is at
`http://127.0.0.1:8080`. The local SMTP inbox is at `http://127.0.0.1:8025`
and accepts mail on port `1025`. It captures OTP emails and does not deliver
them externally. MySQL restarts automatically after Docker restarts unless you
explicitly stop it. For this local-only stack, sign in to phpMyAdmin with user
`habbaty` and password `habbaty_local_password`. The schema is loaded when the
MySQL volume is first created. For an existing database, import
`database/schema.sql` in phpMyAdmin.
If the existing `pharmacies.status` column does not include `rejected`, apply
`database/migrations/2026_12_16_add_rejected_pharmacy_status.sql` once before
using the owner console's reject action.
For an existing database, also apply
`database/migrations/2026_12_18_add_staff_qr_badges.sql` once to enable pharmacy
staff accounts and QR badges.
Apply `database/migrations/2026_12_18_add_pharmacy_brand_image.sql` once to add
optional pharmacy brand-image storage to an existing database.

The compose defaults are for local development only. Set
`MYSQL_ROOT_PASSWORD` and `MYSQL_PASSWORD` in the environment before deploying.

## Configure and run Laravel

In `backend/laravel`, set the database values shown below in `.env`, then run
`php artisan key:generate` if `APP_KEY` is empty. The example config sends mail
to the local inbox; configure `MAIL_MAILER`, `MAIL_HOST`, `MAIL_PORT`,
`MAIL_USERNAME`, `MAIL_PASSWORD`, and `MAIL_FROM_ADDRESS` for production SMTP.
Then run `php artisan serve`.
Laravel serves on `http://127.0.0.1:8000`.

## Configure and run CakePHP

In `backend/cakephp`, copy `config/.env.example` to `config/.env`, set the
database URL shown below, and configure `EMAIL_HOST`, `EMAIL_PORT`,
`EMAIL_USERNAME`, `EMAIL_PASSWORD`, `EMAIL_TLS`, and `EMAIL_FROM_ADDRESS` for
your SMTP provider before production. Then run
`bin/cake server -H 127.0.0.1 -p 8001`.
CakePHP serves on `http://127.0.0.1:8001`.

```text
DB_HOST=127.0.0.1
DB_PORT=3307
DB_DATABASE=habbaty
DB_USERNAME=habbaty
DB_PASSWORD=habbaty_local_password
```

For CakePHP, use:

```text
DATABASE_URL=mysql://habbaty:habbaty_local_password@127.0.0.1:3307/habbaty?encoding=utf8mb4&timezone=UTC
```

The Next.js frontend proxies `/api/v1` to Laravel at `http://127.0.0.1:8000`
by default. Set `PHARMORA_API_ORIGIN=http://127.0.0.1:8001` before building
and starting Next.js to use CakePHP instead.
Both APIs allow the local frontend origins `http://127.0.0.1:8766` and
`http://localhost:8766` for cross-origin requests during development.

## Run the website locally

Start the selected PHP API, then run the frontend:

```sh
cd frontend
npm run dev
```

Open `http://127.0.0.1:3000`. For production, set `PHARMORA_API_ORIGIN`
before running `npm run build`, then use `npm start`.

## Arabic demo narration

The Arabic homepage demo uses Azure Speech's `ar-EG-SalmaNeural` voice so it
does not depend on visitors having an Arabic voice installed in their browser.
Set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` in the Laravel environment
before publishing. Keep the key on the server; do not add it to frontend
configuration. Use the key and region from the same Azure Speech resource,
then refresh Laravel's cached configuration. The backend caches the six fixed
demo narration tracks and returns an error if Azure is not configured or
available. Verify deployment with
`GET /api/v1/home-demo/narration/0`; a configured service returns `audio/mpeg`.

The frontend listens on all network interfaces. To open it from another device
on the same network, visit `http://<machine-LAN-IP>:3000`. API requests use the
same frontend origin and are proxied to `PHARMORA_API_ORIGIN` (Laravel by
default), so the API does not need to be exposed directly to that device. Allow
port 3000 through the machine's firewall only on networks you trust.

## Initial platform owner

Set `HABBATY_OWNER_PASSWORD` in the selected backend's local `.env` file to a
unique password of at least 12 characters. Replace the example value with a
real local secret. Then create the first owner using
one of:

```sh
cd backend/laravel
php artisan habbaty:create-owner "Platform Owner" owner@example.com +15550000000
```

```sh
cd backend/cakephp
bin/cake create_owner "Platform Owner" owner@example.com +15550000000
```

Owner accounts are never created by public registration. The API stores only
hashed passwords and hashed, expiring bearer tokens.

Password reset codes are emailed, expire after 10 minutes, allow at most five
verification attempts, and are stored as hashes. A successful reset revokes
all existing API tokens for that account. The request response does not reveal
whether an email address belongs to an account. Import the updated
`database/schema.sql` on existing MySQL volumes to create the reset-code table.

Staff QR badges are opaque, randomly generated credentials. The database stores
only their SHA-256 hashes; each badge expires after 90 days and can be reissued
or revoked by a pharmacy owner. Reissuing or revoking a badge also invalidates
the staff member's existing API sessions. A badge can be issued only for an
approved pharmacy, and its credential is returned only when first issued or
reissued. Staff can scan the badge from a secure browser context (HTTPS or
localhost); when camera access is unavailable, the same credential can be
entered manually. Camera permission is granted by the browser and does not
require an API setting.

## Public website SEO

The public landing page and public content pages include structured metadata
and are indexable. Login, registration, password-reset, and admin pages are
intentionally excluded from search. Set `PHARMORA_SITE_URL` to the deployed
HTTPS origin (for example, `https://www.example.com`) before starting or
building the frontend. Its lifecycle scripts regenerate `robots.txt` and the
sitemap from public HTML pages; without this setting, the sitemap keeps a
placeholder host and is not ready for search engines. Submit the deployed
sitemap in Google Search Console and Bing Webmaster Tools after launch.

Public page URLs include the selected language (for example, `/en/features` or
`/ar/features`). New operational articles are currently published in English
and Arabic; their other language routes are not included in the sitemap until
translated. The shared `frontend/page-controller.js` keeps language paths and
browser history in sync across the public site, password reset, and admin
pages. Next.js handles language-prefixed routes and their static assets;
Apache rewrite rules are not required when using the Next.js server.

## API

Both apps expose the same `/api/v1` routes:

- `GET /health`
- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`
- `POST /auth/staff/qr` (staff badge sign-in)
- `POST /auth/forgot-password`, `POST /auth/reset-password`
- `GET /me`, `GET /pharmacies`, `GET /pharmacies/{id}`
- Laravel pharmacy owner: `GET|POST /pharmacies/{id}/inventory`
- Pharmacy owner: `GET|POST /pharmacies/{id}/staff`,
  `POST|DELETE /pharmacies/{id}/staff/{staffId}/qr-badge`
- Owner-only: `PATCH /pharmacies/{id}/review`, `GET /dashboard/summary`,
  `GET /activities`
- Laravel owner-only: `GET /accounts`, `PATCH /accounts/{id}`, and
  `POST /accounts/{id}/notifications`
- Laravel authenticated-account: `GET /notifications` and
  `PATCH /notifications/{id}/read`

The pharmacy list supports `status`, `search`, `page`, `limit`, and
`license_within_days` query parameters and returns pagination metadata. The
owner console at `frontend/admin.html` uses owner login, verifies the account
role, and reads pharmacy, license, summary, and activity data from these
protected endpoints. Review actions are persisted and recorded in the activity
log. The Laravel Accounts section can deactivate or reactivate users, revoke
access tokens and staff badges, and send an email plus an in-app notification.
Account records are preserved when deactivated, and the last active platform
owner cannot be deactivated. Recipients can read in-app notifications from
their pharmacy workspace; platform owners can read theirs from the admin
notification menu. These account-management endpoints are not yet implemented
in the CakePHP backend. The console does not show weekly order history,
uploaded documents, or send pharmacy license reminders because those features
are not represented by the current API.

Laravel inventory creation requires a barcode and expiry date, positive stock
and reorder quantities with the reorder point below stock, and positive buy and
sell prices with the sell price above the buy price. The pharmacist form can
scan a barcode with the device camera and announce a successful scan using the
browser's speech support.

Registration creates a pharmacist account and a pharmacy in review status. An
email address is required so the account can receive password-reset codes.
The registration form optionally accepts a JPEG, PNG, GIF, WebP, or BMP brand
image up to 2 MB; uploaded images are stored outside the database and their
relative path is saved on the pharmacy record. For Laravel, run
`php artisan storage:link` to serve images from the public storage disk.
Review actions accept `{"action":"accept"}`, `{"action":"reject"}`, or
`{"action":"suspend"}`. Login and registration return bearer tokens; send them
as `Authorization: Bearer <token>` on protected routes. The frontend auth form
and owner console use the configured API base URL and require an owner account
for administrative access.

From the pharmacy sign-in screen, an approved pharmacy owner can create staff
accounts and download their QR badges. Staff can scan a badge with the
camera or enter its code manually. Build the local QR tools after installing
frontend dependencies with `cd frontend && npm install && npm run build:qr`.

Never commit `.env` files or production credentials.

# Pharmora (صيدليتك)

**Smart Pharmacy Management for Modern Pharmacies**

Pharmora (صيدليتك) is a pharmacy management platform designed to help Egyptian pharmacies organize their daily operations through one centralized system.

The platform aims to simplify pharmacy administration, improve staff access management, and provide better visibility into important operational information.

Its broader vision is to help pharmacy owners move beyond traditional manual workflows toward more organized, data-driven pharmacy management.

## Project Overview

Pharmacies deal with several operational challenges, including medicine inventory, expiry dates, stock availability, staff management, and business performance.

Pharmora aims to address these challenges through a unified platform that connects pharmacy owners, employees, and platform administrators.

The system is designed around three main user groups:

- **Pharmacy Owners:** Register and manage pharmacies, manage employees, and control staff access.
- **Pharmacy Staff:** Access their pharmacy workspace through authorized authentication.
- **Platform Administrators:** Review pharmacy applications, manage pharmacy approval status, and monitor platform activity.

The platform supports both Arabic and English interfaces, with RTL support for Arabic users.

## Core Features

### 1. Pharmacy Management

- Pharmacy registration and account creation.
- Pharmacy applications submitted for administrative review.
- Pharmacy approval, rejection, and suspension workflows.
- Optional pharmacy brand-image uploads.
- Pharmacy search, filtering, and pagination.

### 2. Staff Management

- Create and manage pharmacy staff accounts.
- Generate individual QR access badges.
- Authenticate staff by scanning QR codes.
- Manual badge-code entry when camera access is unavailable.
- Reissue or revoke staff badges.
- Automatic session invalidation when badges are revoked or reissued.

### 3. Secure Authentication

- User registration and login.
- Bearer-token authentication.
- Secure password hashing.
- Password recovery through email verification codes.
- Expiring password-reset codes.
- Session revocation after successful password resets.

### 4. Platform Administration

- Dedicated platform-owner dashboard.
- Pharmacy management and review.
- License-related information.
- Dashboard summary.
- Platform activity logs.
- Protected administrative operations.

### 5. Bilingual Experience

- Arabic and English interfaces.
- Right-to-left Arabic layouts.
- Language-aware navigation and URLs.
- Public product information and FAQ pages.

## Product Vision

Pharmora is being developed with a broader goal: making pharmacy operations easier to understand and manage.

Future product capabilities include:

- **Inventory Monitoring:** Track medicine quantities and stock availability.
- **Expiry Tracking:** Identify medicines approaching their expiration dates.
- **Low-Stock Alerts:** Highlight products that may need replenishment.
- **Business Insights:** Help pharmacy owners understand revenue and operational trends.
- **Operational Reporting:** Provide useful information for better purchasing and management decisions.

These capabilities represent the product direction and should not be confused with features already exposed by the current API.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript |
| Backend | PHP, Laravel, CakePHP |
| Database | MySQL |
| Infrastructure | Docker Compose |
| Database Management | phpMyAdmin |
| Authentication | Bearer Tokens |
| Staff Access | QR Code Authentication |
| Email Testing | Local SMTP Capture |

The backend includes two equivalent API implementations:

- `backend/laravel/` — Laravel API.
- `backend/cakephp/` — CakePHP API.

Both implementations use the shared database schema in `backend/database/schema.sql`.

**Important:** Run only one backend API implementation at a time against the shared database.

## Project Structure

```text
Saydaletic/
├── UI/
│   └── screenshots/
├── backend/
│   ├── database/
│   │   ├── schema.sql
│   │   └── migrations/
│   ├── laravel/
│   ├── cakephp/
│   └── docker-compose.yml
├── frontend/
│   ├── admin.html
│   ├── admin.css
│   ├── admin.js
│   └── api-config.js
└── README.md

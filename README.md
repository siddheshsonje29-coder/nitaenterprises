# Nita Enterprises – Lighting and Sound System

Full-stack 3D business website, **Smart Quotation Management System**, and **Billing & Invoice Management System** built for **Nita Enterprises – Lighting and Sound System** (Kalyan West, Maharashtra).

---

## Business Details

- **Business Name:** Nita Enterprises – Lighting and Sound System
- **Owner:** Chandrakant Sonje
- **Phone:** `9594986311` / `8591316358`
- **Confirmed WhatsApp:** `8591316358`
- **Email:** `nitaenterprises03@gmail.com`
- **Address:** B/106 Gurukrupa Apartment, Thangewadi, Syndicate, Kalyan (West), Maharashtra, India.

---

## Key Features

### 1. Public 3D Business Website (`/`)
- **Brand Design System:** Deep Black (`#08090D`), Charcoal (`#12141A`), Metallic Gold (`#F5B82E`), Bronze (`#B87932`), and Crisp White (`#FFFFFF`) typography (`Outfit` + `Inter`).
- **Interactive 3D Scenes (Three.js / React Three Fiber):**
  - `Logo3D` — Rotating metallic-gold emblem featuring the Nita Enterprises circular logo, orbiting energy rings, audio equalizer bars, and floating particles.
  - `Speaker3D` — Sound system stage setup with pulsing woofers, mixer console, and expanding sound-wave rings.
  - `Projector3D` — Dark auditorium projector casting a warm light beam onto a projection screen.
  - `Battery3D` — Home backup inverter and tubular battery showcase with animated energy flow.
  - Performance-safe `SafeCanvas` wrapper using `IntersectionObserver` to pause off-screen rendering, pointer-tilt without scroll trapping, and `prefers-reduced-motion` support.
- **Nita Smart Experience (`#smart-experience`):**
  - **Event Setup Builder:** Interactive configuration for event type, indoor/outdoor venue, audience size, sound, projector, lighting, and date with a live `EventSetup3D` stage arrangement preview.
  - **Power Backup Assistant:** Home/Shop appliance load selector, usage duration, and existing setup assessment with an indicative recommendation.
  - **Smart Enquiry Generator:** Live formatted summary and one-click WhatsApp enquiry dispatch to `8591316358`.
- **Services, Gallery, FAQ & Contact:** 6 interactive service cards with detail modal, illustrative showcase gallery with category filters and lightbox, 7-item FAQ accordion, Google Maps embed, validated inquiry form, and responsive desktop/mobile quick-action bars.

### 2. Customer Quotation Portal (`/get-quotation` & `/track-quotation`)
- **4-Step Quotation Wizard (`/get-quotation`):**
  1. Service selection across all 6 services.
  2. Dynamic service-specific fields (including optional JPG/PNG/WebP photo uploads for Electrical Repairs and Battery Servicing).
  3. Customer contact & location details with validation.
  4. Review & edit summary, accuracy confirmation, and database persistence generating a unique sequential Request ID (`NITA-YYYY-XXXX`).
- **Customer Tracking Portal (`/track-quotation`):**
  - Verifies both Request/Quotation ID and registered 10-digit mobile number before exposing status timeline, itemized quote, PDF download, or Accept/Decline actions.

### 3. Protected Admin Portal (`/admin/*`)
- **Authentication:** `bcryptjs` password hashing, `HttpOnly` JWT session cookies (`nita_admin_token`), role middleware (`requireAdmin`), Helmet headers, and rate-limited endpoints.
- **Quotations Management (`/admin/dashboard`, `/admin/quotations`, `/admin/quotations/:id`):**
  - 8 status counters, searchable/filterable/sortable requests table, itemized quotation editor (`Subtotal = Sum(qty × unitPrice) + charges`, `Final Total = Subtotal - Discount + Applicable Taxes`), PDF generation (`pdfkit` with `₹` Indian formatting), WhatsApp sharing with secure token PDF link, and optional Nodemailer email delivery.
- **Separate Billing & Invoice System (`/admin/billing`, `/admin/billing/create`, `/admin/billing/:id`, `/admin/billing/:id/edit`):**
  - Completely independent from quotations — create direct bills without a prior request or quote.
  - **Cash-Memo Layout & PDF:** Matches the Nita Enterprises Cash-Memo structure (`CASH-MEMO`, centered header, logo, `No. | DESCRIPTION | QTY. | RATE | AMOUNT` bordered grid, Indian Rupees in words, and `PROPRIETOR` signature block).
  - **Financial Controls:** Decimal quantities, fixed/% discounts, configurable optional taxes, multi-payment transaction history (`Cash`, `UPI`, `Bank Transfer`, `Other`), automatic `Paid` / `Partially Paid` / `Unpaid` calculation, draft editing locks once finalized, revised draft workflow, VOID cancellation preserving bill numbers, duplicate copy printing, and full `AuditLogs`.
- **Customers (`/admin/customers`) & Settings (`/admin/settings`):**
  - Reusable customer directory, editable business/tax/terms configuration, and reusable product/service catalogue.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router 7, Framer Motion, Lucide React |
| **3D Graphics** | Three.js, `@react-three/fiber`, `@react-three/drei` |
| **Backend** | Node.js (v24+), Express 5, TypeScript (`tsx`) |
| **Database** | MongoDB Atlas (Mongoose) with automatic persistent local SQLite (`node:sqlite`) fallback |
| **PDF & Email** | PDFKit (with `Segoe UI` TTF for `₹` glyph support), Nodemailer |
| **Security** | `bcryptjs`, `jsonwebtoken` (`HttpOnly` cookies), `helmet`, `cors`, `express-rate-limit`, `multer` |

---

## Project Structure

```text
c:\NITA ENTERPRISES
├── public/                     # Static assets (logo favicon, robots.txt, sitemap.xml)
├── server/
│   ├── assets/fonts/           # TTF fonts for Indian Rupee (₹) PDF rendering
│   ├── middleware/             # JWT admin auth & Multer image upload restrictions
│   ├── models/                 # Mongoose schemas (Quotations & Billing collections)
│   ├── repositories/           # Dual MongoDB Atlas / SQLite persistence stores
│   ├── routes/                 # Public, Quotation Admin, and Billing API routes
│   ├── services/               # PDF generators, Nodemailer service, INR number-to-words
│   ├── tests/                  # End-to-end API & PDF verification suites
│   ├── config.ts               # Environment configuration loader
│   └── index.ts                # Express server setup
├── src/
│   ├── assets/                 # Business logo & illustrative gallery visuals
│   ├── components/
│   │   ├── 3d/                 # SafeCanvas, Logo3D, Speaker3D, Projector3D, Battery3D, EventSetup3D
│   │   ├── admin/              # Protected AdminLayout with sidebar navigation
│   │   ├── billing/            # Live CashMemoPreview component
│   │   ├── smart-experience/   # EventSetupBuilder, PowerBackupAssistant, SmartEnquiryGenerator
│   │   └── ...                 # Hero, About, Services, Showcases, Gallery, FAQ, Contact, Footer
│   ├── data/                   # Confirmed business data & service definitions
│   ├── hooks/                  # Motion & WebGL capability preferences
│   ├── pages/                  # Quotation wizard, tracker, and admin/billing pages
│   ├── services/               # Client API wrappers & repository adapters
│   ├── types/                  # Domain TypeScript types
│   ├── App.tsx                 # Route definitions
│   └── main.tsx                # Application entry point
├── .env.example                # Environment variable template
├── tsconfig.app.json           # Frontend TypeScript configuration
├── tsconfig.server.json        # Backend TypeScript configuration
└── vite.config.ts              # Vite + Tailwind + API/uploads proxy config
```

---

## Environment Configuration

1. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Update `.env` values as needed:
   - **`MONGODB_URI`**: Paste your MongoDB Atlas connection string. If left empty, the backend automatically persists data locally in `server/data/nita_enterprises.db` using Node's built-in `node:sqlite`.
   - **`JWT_SECRET`**: Use a long random string in production.
   - **`ADMIN_EMAIL` / `ADMIN_PASSWORD`**: Initial admin account seeded on first startup.
   - **`SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS`**: Optional SMTP credentials (e.g., Gmail App Password) for owner notifications and emailing quotation PDFs.

> **Security Note:** `.env`, `server/data/`, and `server/uploads/` are excluded in `.gitignore`. Never commit real credentials or secrets.

---

## Getting Started

### Install Dependencies
```powershell
npm install
```

### Run Full-Stack Development Server (Frontend + Backend)
```powershell
npm run dev:full
```
- **Frontend (Vite):** `http://localhost:5173`
- **Backend API (Express):** `http://127.0.0.1:4000` (proxied automatically by Vite under `/api` and `/uploads`)

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev:full` | Runs Express API (`dev:server`) and Vite frontend (`dev`) concurrently |
| `npm run dev` | Runs Vite frontend only |
| `npm run dev:server` | Runs Express backend in watch mode (`tsx watch`) |
| `npm run start:server` | Starts Express backend (`tsx server/index.ts`) |
| `npm run build` | Type-checks frontend (`tsc -b`) and builds production bundle (`dist/`) |
| `npm run preview` | Previews the production Vite build |
| `npm run lint` | Runs Oxlint across the codebase |

---

## Application Routes

### Public Routes
- `/` — Main Nita Enterprises website & Nita Smart Experience
- `/get-quotation` — 4-step customer quotation request wizard
- `/track-quotation` — Customer quotation status & PDF tracker

### Protected Admin Routes
- `/admin/login` — Admin sign-in
- `/admin/dashboard` — Quotation overview & KPIs
- `/admin/quotations` — Searchable/filterable quotation requests table
- `/admin/quotations/:id` — Quotation editor, PDF preview, WhatsApp & email dispatch
- `/admin/billing` — Billing & Invoices dashboard
- `/admin/billing/create` — Direct Cash-Memo / Bill builder with live preview
- `/admin/billing/:id` — Printable Cash-Memo view, payments, WhatsApp share & audit log
- `/admin/billing/:id/edit` — Draft bill editor
- `/admin/customers` — Customer directory
- `/admin/settings` — Business info, tax/terms configuration & item catalogue

---

## Testing & Verification

Run the automated end-to-end backend, calculation, auth, and PDF tests (uses isolated temporary test directories under `server/data/`):

```powershell
npx tsx server/tests/e2eFlowTest.ts
npx tsx server/tests/e2eBillingTest.ts
```

Verify TypeScript compilation and production bundling:

```powershell
npx tsc -p tsconfig.server.json
npm run build
```

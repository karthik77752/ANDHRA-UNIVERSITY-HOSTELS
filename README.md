# ANDHRA UNIVERSITY HOSTELS

A full-stack hostel accommodation, room allocation, fee payment, and mess management web application built for the Hostel Office of Andhra University.

## Project Structure
- `frontend/` — React + Vite + Tailwind CSS web application
- `backend/` — Node.js + Express + Prisma API & database scripts

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Backend**: Node.js, Express, Zod, Helmet, Rate Limiting, Double-submit CSRF + `httpOnly` JWT cookies
- **Database**: SQLite via Prisma ORM (`backend/prisma/schema.prisma` is PostgreSQL-ready)
- **Payments**: Razorpay (Test Mode) behind `backend/src/services/paymentService.js`
- **Documents & Exports**: PDFKit (official PDF receipts), ExcelJS (`.xlsx`/`.csv` import & export)

---

## Quick Setup & Run Instructions

### 1. Configure Environment Variables
Copy `.env.example` into `backend/.env` and update values as needed:
```bash
cp .env.example backend/.env
```
Important keys in `backend/.env`:
- `JWT_SECRET`: Strong random secret string
- `ADMIN_INITIAL_USERNAME` & `ADMIN_INITIAL_PASSWORD`: Initial admin credentials used by the seed script
- `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET`: Optional Razorpay Test keys (`rzp_test_...`). If left blank in development, the payment service automatically runs a local Razorpay Test Checkout simulator while still enforcing full server-side HMAC-SHA256 signature verification.

### 2. Install Dependencies
```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 3. Initialize Database & Seed Data
```bash
npm --prefix backend run prisma:generate
npm --prefix backend run prisma:push
npm --prefix backend run seed
```

### 4. Start Development Servers
From the project root:
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

### 5. Run Unit Tests & Production Build
```bash
npm test
npm run build
```

---

## Deploying to Render (Persistent PostgreSQL + Single Web Service)
A `render.yaml` Blueprint is included so you can deploy directly on Render's free tier without data loss on restarts/redeploys:

1. Push this repository to GitHub/GitLab.
2. In Render Dashboard, click **New → Blueprint** and select your repo (or create a **PostgreSQL** database + **Web Service** manually):
   - **Build Command**: `npm run render-build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
   - **Environment Variables**: `NODE_ENV=production`, `DATABASE_URL=<Render PostgreSQL Internal/External URL>`, `JWT_SECRET=<random string>`, `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD`.
3. On startup, `backend/scripts/prepare-db.js` automatically detects `postgresql://` in `DATABASE_URL`, switches Prisma to PostgreSQL, pushes the schema non-destructively, seeds initial data idempotently, and serves both the `/api/*` backend and `frontend/dist` frontend from the same origin (avoiding cross-domain cookie/CORS issues).

## Switching Locally from SQLite to Free PostgreSQL
This project does **not** use MongoDB. It uses Prisma ORM with SQLite locally (zero setup required) and includes a ready-to-use PostgreSQL schema at `backend/prisma/schema.postgresql.prisma` for free PostgreSQL hosting (e.g., [Neon](https://neon.tech), [Supabase](https://supabase.com), or local PostgreSQL):

1. Copy `backend/prisma/schema.postgresql.prisma` over `backend/prisma/schema.prisma`.
2. Set `DATABASE_URL="postgresql://user:password@host:5432/au_hostels?sslmode=require"` in `backend/.env`.
3. Run:
   ```bash
   npm --prefix backend run prisma:generate
   npm --prefix backend run prisma:push
   npm --prefix backend run seed
   ```

---

## Walkthrough: How to Test Each Role

> **Note:** Seeded accounts exist in the database via `prisma/seed.js`, and no credentials are exposed openly in the web interface.

### 1. Student Flow (`/student/register` & `/student/login`)
- **Register a new student** on `/student/register` (e.g., Male 1st year B.Tech CSE → auto-assigned `BLOCK-07`; Male 3rd year Chemical Engineering → `BLOCK-02`; Female B.Tech → `BLOCK-04`).
- Or sign in with a seeded student (e.g., `AU2026CS001` / `Student@123`).
- On `/student/dashboard`, inspect your rule-assigned block and click **Hostel Allocation**.
- On `/student/allocation`, filter floors, click any **Green** room to inspect amenities, and click **Select this room** to acquire a 10-minute transactional lock.
- On `/student/payment`, confirm the pre-selected room fee (`₹8,180` standard vs `₹13,250` IT&CA), complete the Razorpay test checkout, and download the **PDF Receipt**.
- Visit `/student/mess-dues` to pay single or multiple pending mess bills and download receipts from the **Paid** tab.

### 2. Hostel Manager Flow (`/employee/login`)
- Sign in using employee code `MGR001` (password `Staff@123` from seed).
- View live room/bed KPIs and collections on `/manager/dashboard`.
- Filter rooms on `/manager/rooms` and click any row to inspect occupants.
- Filter payments on `/manager/payments` and export `.xlsx` or `.csv`.
- Check cleared/pending students on `/manager/mess-clearance`.
- Download the Excel template on `/manager/mess-upload`, edit/add rows, upload to preview row-level validation errors, and confirm import.

### 3. Cashier Flow (`/employee/login`)
- Sign in using employee code `CSH001` (password `Staff@123` from seed).
- Register a walk-in student at `/cashier/register-student`.
- Search any student by Registration Number at `/cashier/collect-payment`, record cash payment for Room Fee or Mess Bills, and download/print the official PDF receipt.
- Review today’s Cash vs Online summary and personal receipt log on `/cashier/dashboard`.

### 4. Admin Flow (`/admin/login` — footer link)
- Click the small **Admin** link in the footer (or go to `/admin/login`).
- Sign in with the initial seeded credentials from `server/.env` (`Andhra University` / `Karthik`).
- You will be prompted immediately to **change the initial admin password** before accessing the admin dashboard.
- Manage employees (`/admin/employees`), rename blocks or bulk-import rooms (`/admin/blocks-rooms`), edit priority block assignment rules (`/admin/block-rules`), update colleges/branches/degrees/fees (`/admin/academics-fees`), and inspect `/admin/audit-logs`.
- Note: 5 consecutive failed admin logins trigger a 15-minute account lock recorded in the audit log.

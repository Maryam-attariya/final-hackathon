# Sahulat – one app for everyday services

FemHack 2026 · MWAD-F (Final) · MERN + Socket.IO
Customers book home / health / bills / tutoring services, providers manage jobs live, admins run the marketplace.

```
Sahulat/
├── backend/            Node + Express + MongoDB + Socket.IO
│   ├── config/         db, constants (roles, statuses, transitions), socket, cloudinary
│   ├── models/         User, ProviderProfile, Service, Booking, Counter, Wallet, WalletTransaction,
│   │                   Payment, Notification, Review, Availability
│   ├── controllers/    auth, provider, booking, payment, wallet, notification, review, admin, service
│   ├── middleware/     auth (JWT + RBAC), upload (Multer), validateObjectId, sanitize, errorHandler
│   ├── routes/
│   ├── utils/          notify, wallet, slots, bookingEvents, ApiError, asyncHandler
│   ├── data/           services.csv + providers.csv from the Sahulat Data Pack
│   └── server.js
├── frontend/           React + Vite + Tailwind + React Router + Axios + React Hook Form
└── docs/               ARCHITECTURE.md, Postman collection
```

## Quick start

Requirements: Node 18+, MongoDB running locally (or an Atlas URI).

```bash
# 1) Backend
cd backend
cp .env.example .env          # set JWT_SECRET (long random string) and MONGO_URI
npm install
npm run dev                   # http://localhost:5000

# 2) Frontend (new terminal)
cd frontend
npm install
npm run dev                   # http://localhost:5173  (proxies /api and /socket.io to :5000)
```

In development, the first server start creates demo users, services, and providers if the database is empty. It never clears existing data. Automatic setup is disabled in production unless `AUTO_SEED=true` is explicitly set; use `AUTO_SEED=false` to disable it in development.

### Seeded accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@sahulat.pk | Admin@12345 |
| Customer | customer@sahulat.pk | Customer@123 |
| Customer 2 | customer2@sahulat.pk | Customer@123 |
| Provider (verified, AC Repair, Clifton/DHA/PECHS) | provider@sahulat.pk | Provider@123 |
| Provider (pending verification) | pending@sahulat.pk | Provider@123 |
| 40 data-pack providers | provider01@sahulat.pk … | Provider@123 |

Admin sign-up on the register page needs the invite code from `ADMIN_INVITE_CODE` in `.env` (default `SAHULAT-ADMIN-2026`).

## Live demo script (request → completion)
1. Window A: login as **customer** → Services → *AC Repair* → area Clifton → Request.
2. Window B: login as **provider@sahulat.pk** → "New requests" shows the job instantly + bell notification.
3. Provider: open job → *Accept job* (set price) → customer's page updates live.
4. Customer: *Pay from wallet* (click twice / refresh: no double charge) → *View receipt* (QR → public tracking).
5. Provider: *On the way → In Progress → Completed*; customer sees every step live; customer leaves a review.
6. Window C: **admin** → dashboard counters move live; Providers tab verifies `pending@sahulat.pk`; Bookings tab → search / filter / Export CSV.

## Task coverage
| # | Core task | Where |
|---|---|---|
| 1 | Auth & RBAC | `authController`, `middleware/auth.js`, admin invite code, ownership checks in controllers |
| 2 | Provider management | `providerController` (Multer upload, verify/reject, verified badge in UI) |
| 3 | Booking lifecycle | `bookingController`, `Booking` model (tracking `SH-YYYY-NNNN`, immutable history) |
| 4 | Real-time | `config/socket.js`, `utils/notify.js`, `Notification` model, bell with unread count + mark-as-read |
| 5 | Wallet payment | `paymentController` (idempotent), `walletController`, receipt page |
| 6 | Admin dashboard | `adminController`, `AdminDashboard`, `AdminBookings` (search + filters) |

Stretch goals done: QR receipt → public tracking page, reviews with rating aggregation, CSV export,
provider availability with slot-conflict prevention. (PDF export: the receipt has Print / Save as PDF; no server-side PDF reports.)

## API overview
Full list in `docs/Sahulat.postman_collection.json` (import into Postman). Main groups:
`/api/auth`, `/api/services`, `/api/providers`, `/api/bookings`, `/api/bookings/:id/pay`, `/api/wallet`,
`/api/notifications`, `/api/reviews`, `/api/admin`, `/api/public/track/:trackingNo`.
Socket events: `booking:new`, `booking:updated`, `notification:new`, `provider:applied`.

## AI tools declaration
This project was generated with the help of **Claude (Anthropic)**. As per the rules, the author must read and be able
to explain every file before submission.

## Known limitations (honest report)
- Written in one pass and **not yet run against a live MongoDB by the generator**: the code was syntax-checked, all modules load, and the frontend builds, but please run the demo script above once and report/fix anything that breaks.
- `bcryptjs` (pure-JS bcrypt) is used instead of native `bcrypt` to avoid build problems on Windows.
- Money is simulated; wallet top-up is a fake endpoint. Payments are not paid out to providers.
- Payment uses sequential atomic steps with compensation (no multi-document transactions, since a standalone MongoDB does not support them).
- UI is English only (no Urdu toggle yet). No automated tests.
- Local document storage is used unless Cloudinary keys are set (files in `backend/uploads` are served only to owner/admin).

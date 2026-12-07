# Sahulat – Architecture

```mermaid
flowchart LR
  subgraph Client["Frontend (React + Vite + Tailwind)"]
    UI[Pages & components]
    CTX[Auth / Socket / Toast context]
    AX[Axios + JWT interceptor]
    SC[socket.io-client]
  end
  subgraph Server["Backend (Node + Express)"]
    MW[helmet · cors · sanitize · rate-limit]
    AUTH[protect + requireRole + ownership checks]
    RT[Routes → Controllers]
    SIO[Socket.IO server<br/>JWT handshake · rooms user:ID / role:X]
    UP[Multer (memory)]
  end
  DB[(MongoDB<br/>Mongoose)]
  FS[(Cloudinary<br/>or private local uploads/)]

  UI --> CTX --> AX -->|REST /api| MW --> AUTH --> RT --> DB
  SC <-->|WebSocket + JWT| SIO
  RT -->|emit booking:updated / notification:new| SIO
  RT --> UP --> FS
  SIO --> DB
```

## Booking lifecycle (server enforced)
```
Requested ──provider──▶ Accepted ──provider──▶ On the way ──provider──▶ In Progress ──provider──▶ Completed
    │                      │                      │                         │
    └──customer/admin──────┴────customer/provider/admin (see table)────────┴──admin──▶ Cancelled
```
Every transition is validated against `config/constants.js → TRANSITIONS` (who may move from which status to which),
and appended to `statusHistory`. History is immutable: a `pre('save')` guard rejects changes to existing entries and
query middleware rejects `$set/$pull/...` on `statusHistory`; no API route edits history.

## Key security decisions
| Concern | Implementation |
|---|---|
| Passwords | bcrypt (bcryptjs, cost 12), never returned (`select:false` + toJSON strip) |
| Auth | JWT; user re-loaded from DB on every request so disabled users are blocked instantly |
| RBAC | `requireRole()` per route + ownership check (`canAccess`) inside booking/receipt/notification/document controllers |
| Admin sign-up | needs `ADMIN_INVITE_CODE` (timing-safe compare) |
| Uploads | Multer memory storage, 5 MB, PDF/JPG/PNG only, random file names, documents only readable by owner/admin |
| NoSQL injection | `$`/dotted keys stripped from body/query/params + schema casting |
| Double booking | unique partial index `(provider, date, slot)` where `slotLock = true` |
| Double charge | `Idempotency-Key` + unique index `(customer, key)`; unique partial index on `booking` for live payments; atomic wallet debit `balance >= amount` |
| Sockets | JWT in handshake; sockets can only join their own `user:<id>` room + their role room |
| CSV export | formula-injection safe |

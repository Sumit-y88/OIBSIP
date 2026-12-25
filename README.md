<div align="center">

# 🍕 SliceRush — Pizza Delivery Platform

**A full-stack MERN pizza ordering app with a custom pizza builder, Razorpay payments (test mode), live order tracking, and an admin inventory dashboard.**

🌐 **Live Demo:** [slice-rush-pizza.vercel.app](https://slice-rush-pizza.vercel.app/)

![Node.js](https://img.shields.io/badge/Node.js-20+-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-6+-47A248?logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-06B6D4?logo=tailwindcss&logoColor=white)
![Razorpay](https://img.shields.io/badge/Razorpay-Test%20Mode-0C2451?logo=razorpay&logoColor=white)

</div>

---

## 📖 Overview

SliceRush lets customers order from a menu of signature pizzas or **build their own** from a live inventory of bases, sauces, cheeses, and vegetables. Payments run through **Razorpay (test mode)**, stock is deducted atomically only after a payment is confirmed, and both customers and the kitchen see order status changes in **real time** over WebSockets.

Admins get a dedicated dashboard to manage inventory, move orders through the kitchen, and receive **automatic low-stock email alerts**.

> Built as the final-level full-stack project of the **Oasis Infobyte Internship Program (OIBSIP)**.

## 📸 Screenshots

### Homepage
![Homepage](docs/screenshots/homepage.jpg)

### Signature Menu
![Signature Menu](docs/screenshots/menu-page.png)

### Customer Dashboard
![Customer Dashboard](docs/screenshots/dashboard.png)

### Custom Pizza Studio
![Custom Pizza Studio](docs/screenshots/custom-pizza-page.png)

### Cart
![Cart](docs/screenshots/cart-page.png)

### Registration
![Registration](docs/screenshots/register-page.png)

### Admin Sign In
![Admin Sign In](docs/screenshots/admin-login-page.png)

### Admin Orders Board
![Admin Orders Board](docs/screenshots/admin-dashboard.png)

### Admin Inventory
![Admin Inventory](docs/screenshots/inventory.png)

---

## ✨ Features

### 👤 Customers
- **Registration with email verification** (24-hour link), login, and password reset (1-hour link)
- **Signature menu** — six pre-built pizzas, ready to add to cart
- **Custom pizza builder** — pick a base, sauce, cheese, and up to **6 vegetables**; price updates from live inventory
- **Cart & checkout** with a validated Indian delivery address (10-digit mobile, 6-digit pincode) — automatically saved to your profile and pre-filled on future orders
- **Customer profile (`/profile`)** — edit name, phone, and saved delivery address, change password, and browse filterable order history (`All` / `Active` / `Completed / Past`)
- **Razorpay Checkout** for payment (test mode)
- **Live order tracking** — a status stepper that updates instantly via Socket.IO
- **Order history** and detailed order pages with human-readable order numbers (e.g. `PZ-20261207-0001`)

### 🛠️ Admins
- Separate **admin login** (`/admin/login`) — admins are created only by the seed script
- **Real-time order board** — new paid orders pop in live; advance status `ORDER_RECEIVED → IN_KITCHEN → SENT_TO_DELIVERY`
- **Inventory management** — edit price, low-stock threshold, and availability, and set or adjust stock levels (new items can also be created through the API)
- **Stock audit trail** — every stock change is written to a log with its source and reason
- **Low-stock email alerts** — scheduled check with a per-item cooldown so you don't get spammed

### ⚙️ Under the hood
- **Server-side pricing** — the client never sends a price; totals are recomputed from the database on every quote and checkout
- **Atomic stock deduction** inside a MongoDB transaction, only on *confirmed* payment
- **HMAC signature verification** for both the client payment callback and the Razorpay webhook
- **Scheduled jobs** (`node-cron`, `Asia/Kolkata`): low-stock alerts and auto-cancellation of abandoned unpaid orders
- **Security hardening** — Helmet, `trust proxy` support, CORS locked to the client origin, Mongo operator sanitising, strict Zod validation on every route, rate limiting on auth endpoints, bcrypt (12 rounds), hashed verification/reset tokens
- **Editorial UI & motion** — photorealistic cursor-tilting hero stage, pizza-themed preloader, GSAP ScrollTrigger reveals, Lenis smooth scrolling, and responsive mobile/tablet/desktop layouts

---

## 🧰 Tech Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 18, Vite, React Router 6, Tailwind CSS 3, React Hook Form + Zod, Axios, Socket.IO Client, React Hot Toast, Lucide Icons, GSAP, Lenis |
| **Backend** | Node.js, Express 4, Mongoose 8, Socket.IO, Zod, JSON Web Tokens, bcryptjs, node-cron, Helmet, express-rate-limit, express-mongo-sanitize, Morgan |
| **Database** | MongoDB 6+ (replica set required for transactions) |
| **Payments** | Razorpay (Orders API, Checkout, Webhooks) — test mode |
| **Email** | [Brevo](https://www.brevo.com) (HTTPS API), [Resend](https://resend.com) (HTTPS API), or any SMTP server via Nodemailer |
| **Testing** | Jest, Supertest, mongodb-memory-server (server) · Vitest, React Testing Library (client) |
| **Tooling** | ESLint 9, Prettier |

---

## 🏗️ Architecture

```
┌──────────────────┐   REST (JWT)    ┌──────────────────────┐        ┌──────────────┐
│  React + Vite    │ ──────────────▶ │  Express API         │ ─────▶ │   MongoDB    │
│  (port 5173)     │ ◀────────────── │  (port 5000)         │ ◀───── │  replica set │
│                  │   Socket.IO     │                      │        └──────────────┘
│  Razorpay        │ ◀═════════════▶ │  node-cron jobs      │ ─────▶  Resend / SMTP
│  Checkout modal  │                 │  Razorpay SDK        │ ◀───── Razorpay webhooks
└──────────────────┘                 └──────────────────────┘
```

### Payment flow

```mermaid
sequenceDiagram
    participant C as Customer (React)
    participant API as Express API
    participant RZP as Razorpay
    participant DB as MongoDB
    participant A as Admin (Socket.IO)

    C->>API: POST /orders/checkout (items + address)
    API->>DB: Re-price from DB, create order (PAYMENT_PENDING)
    API->>RZP: Create Razorpay order
    API-->>C: razorpayOrderId
    C->>RZP: Pay in Checkout modal
    RZP-->>C: payment_id + signature
    C->>API: POST /payments/verify
    API->>API: Verify HMAC signature
    API->>DB: Transaction: deduct stock, status → ORDER_RECEIVED
    API-->>A: order:created
    RZP-->>API: Webhook payment.captured (backup path)
```

### Order lifecycle

```
PAYMENT_PENDING ──▶ ORDER_RECEIVED ──▶ IN_KITCHEN ──▶ SENT_TO_DELIVERY
      │
      ├──▶ PAYMENT_FAILED
      └──▶ CANCELLED   (auto, if still unpaid after 30 minutes)
```

Status changes only move **forward**, and every transition is recorded in the order's `statusHistory`.

---

## 📁 Project Structure

```
OIBSIP/
├── package.json                      # Root convenience scripts
├── docs/screenshots/                 # Application screenshots
└── WebDev-L3-PizzaDelivery/
    ├── frontend/                     # React + Vite frontend
    │   ├── vercel.json               # SPA rewrite for client-side routes
    │   ├── public/images/            # Hero, craft & menu photography
    │   └── src/
    │       ├── api/                  # Axios instance + endpoint map
    │       ├── components/           # UI kit (HeroPizzaStage, PizzaLoader, PizzaVisual, Footer), admin layout, order stepper
    │       ├── context/              # Auth, Cart, Socket providers
    │       ├── hooks/                # useCustomerOrders, useLenisGsap
    │       ├── pages/                # public/ (Home, Terms, PaymentTerms), auth/, user/ (Dashboard, Builder, Cart, Checkout, Profile, Orders), admin/
    │       ├── routes/               # ProtectedRoute, AdminRoute
    │       ├── tests/                # Vitest + RTL
    │       └── utils/                # money + date helpers
    └── backend/                      # Express API
        ├── docs/openapi.yaml         # OpenAPI 3.0 spec
        ├── tests/                    # Jest + Supertest suites
        └── src/
            ├── config/               # env (Zod-validated), db, mailer, razorpay
            ├── controllers/          # Thin HTTP handlers
            ├── services/             # Business logic (auth, pricing, orders, payments, inventory, email)
            ├── models/               # User, InventoryItem, PizzaVariety, Order, StockLog, Counter
            ├── routes/               # auth, customer, payments, admin
            ├── middleware/           # auth, role, validate, rateLimit, errorHandler
            ├── jobs/                 # lowStockJob, cleanupJob
            ├── sockets/              # Authenticated Socket.IO server
            └── seed/                 # Admin user + inventory + pizza varieties
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 20+** (LTS)
- **MongoDB 6+ running as a replica set** — multi-document transactions won't work on a standalone instance. The easiest route is a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster (replica set out of the box).
- A **Razorpay account** with Test Mode keys → [dashboard.razorpay.com](https://dashboard.razorpay.com)

### 1. Clone and install

```bash
git clone https://github.com/Sumit-y88/OIBSIP.git
cd OIBSIP

npm --prefix WebDev-L3-PizzaDelivery/backend install
npm --prefix WebDev-L3-PizzaDelivery/frontend install
```

### 2. Start MongoDB as a replica set

**Option A — MongoDB Atlas (recommended):** create a free cluster and paste its connection string into `MONGODB_URI`.

**Option B — Local with Docker:**

```bash
docker run -d --name slicerush-mongo -p 27017:27017 mongo:7 --replSet rs0

docker exec slicerush-mongo mongosh --eval \
  "rs.initiate({_id: 'rs0', members: [{_id: 0, host: 'localhost:27017'}]})"
```

The default `MONGODB_URI` in `.env.example` (`mongodb://localhost:27017/pizza_app?replicaSet=rs0`) works with this setup.

### 3. Configure environment variables

```bash
cp WebDev-L3-PizzaDelivery/backend/.env.example WebDev-L3-PizzaDelivery/backend/.env
cp WebDev-L3-PizzaDelivery/frontend/.env.example WebDev-L3-PizzaDelivery/frontend/.env
```

At minimum, set these in `server/.env`:

| Variable | What to put |
|----------|-------------|
| `MONGODB_URI` | Your Atlas URI or the local replica-set URI |
| `JWT_SECRET` | A random string of **32+ characters** (e.g. `openssl rand -hex 32`) |
| `RAZORPAY_KEY_ID` | `rzp_test_…` key from the Razorpay dashboard |
| `RAZORPAY_KEY_SECRET` | The matching secret |

> 💡 **Email is optional in development.** If neither Resend nor SMTP is configured, outgoing emails are printed to the server console — copy the verification link from there.

### 4. Seed the database

```bash
npm run server:seed
```

The seed script is idempotent and creates:

- 1 admin account (see credentials below)
- **22 inventory items** — 5 bases, 5 sauces, 4 cheeses, 8 vegetables
- **6 signature pizzas** — Margherita, Farmhouse, Veggie Paradise, Mexican Green Wave, Cheese Burst Supreme, Pesto Garden

### 5. Run the app

Use two terminals:

```bash
npm run server     # API  → http://localhost:5000
npm run client     # App  → http://localhost:5173
```

Health check: `GET http://localhost:5000/api/health`

### 🔑 Default admin credentials

| | |
|---|---|
| **URL** | http://localhost:5173/admin/login |
| **Email** | `admin@pizzaapp.test` (from `ADMIN_SEED_EMAIL`) |
| **Password** | `ChangeMe123` (from `ADMIN_SEED_PASSWORD`) |

> ⚠️ Change these via `server/.env` **before** seeding anywhere other than your local machine.

---

## 🔐 Environment Variables

### Server (`WebDev-L3-PizzaDelivery/backend/.env`)

| Variable | Required | Default | Description |
|----------|:--------:|---------|-------------|
| `NODE_ENV` | | `development` | `development` · `test` · `production` |
| `PORT` | | `5000` | API port |
| `CLIENT_URL` | | `http://localhost:5173` | Allowed CORS / Socket.IO origin and base for email links |
| `MONGODB_URI` | ✅ | — | MongoDB connection string (replica set) |
| `JWT_SECRET` | ✅ | — | HS256 signing secret, **min 32 chars** |
| `JWT_EXPIRES_IN` | | `1h` | Access-token lifetime |
| `RAZORPAY_KEY_ID` | ✅ | — | Razorpay test key ID |
| `RAZORPAY_KEY_SECRET` | ✅ | — | Razorpay test key secret |
| `RAZORPAY_WEBHOOK_SECRET` | | `""` | Required for the webhook endpoint to accept events |
| `BREVO_API_KEY` | | `""` | If set, emails are sent over HTTPS via Brevo v3 API |
| `RESEND_API_KEY` | | `""` | If set (and Brevo is unset), emails are sent through Resend |
| `EMAIL_FROM` | | `Pizza App <onboarding@resend.dev>` | Sender address (`Name <email@domain>`) |
| `SMTP_HOST` / `SMTP_PORT` | | `smtp.ethereal.email` / `587` | SMTP fallback when Brevo/Resend aren't configured |
| `SMTP_USER` / `SMTP_PASS` | | `""` | SMTP credentials — if blank, emails are logged to the console |
| `ADMIN_ALERT_EMAIL` | | `""` | Low-stock alert recipient (falls back to all admin users) |
| `ADMIN_SEED_EMAIL` | | `admin@pizzaapp.test` | Email for the seeded admin |
| `ADMIN_SEED_PASSWORD` | | `ChangeMe123` | Password for the seeded admin (min 8 chars) |
| `DEFAULT_LOW_STOCK_THRESHOLD` | | `20` | Default threshold for new inventory items |
| `LOW_STOCK_CRON` | | `*/30 * * * *` | Low-stock check schedule |
| `ALERT_COOLDOWN_HOURS` | | `24` | Minimum gap between repeat alerts for the same item |
| `GST_RATE` | | `0.05` | Tax rate applied to the subtotal |
| `DELIVERY_FEE_PAISE` | | `3000` | Flat delivery fee in paise (₹30) |

**Email provider priority:** Brevo (`BREVO_API_KEY`) → Resend (`RESEND_API_KEY`) → SMTP (`SMTP_USER` + `SMTP_PASS`) → console log.
Note that Resend's sandbox sender (`onboarding@resend.dev`) can only deliver to your own account email until you verify a domain, and Render's free tier blocks outbound SMTP ports (`587`/`465`)—so use Brevo or Resend HTTPS APIs in production.

### Client (`WebDev-L3-PizzaDelivery/frontend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:5000/api` | REST API base URL |
| `VITE_SOCKET_URL` | `http://localhost:5000` | Socket.IO server URL |

---

## 💳 Testing Payments (Razorpay Test Mode)

1. Use **Test Mode** keys (`rzp_test_…`) in `server/.env`.
2. Add items to your cart, go to checkout, and fill in a delivery address.
3. In the Razorpay modal, use Razorpay's [test card and UPI details](https://razorpay.com/docs/payments/payments/test-card-details/) — for example, UPI ID `success@razorpay` simulates a successful payment.
4. On success the order moves to `ORDER_RECEIVED`, stock is deducted, and the admin dashboard receives it instantly.

### Local webhook testing

The client-side verification already completes orders, but the webhook acts as a safety net (e.g. if the browser closes mid-payment). To test it locally:

```bash
ngrok http 5000
```

Then, in **Razorpay Dashboard → Settings → Webhooks (Test Mode)**:

- **URL:** `https://<your-ngrok-domain>/api/payments/webhook`
- **Secret:** the same value as `RAZORPAY_WEBHOOK_SECRET`
- **Events:** `payment.captured`, `payment.failed`

---

## 🔌 API Overview

Base URL: `http://localhost:5000/api` · Auth: `Authorization: Bearer <JWT>`
The full contract lives in [`server/docs/openapi.yaml`](server/docs/openapi.yaml) — paste it into [editor.swagger.io](https://editor.swagger.io) to explore it interactively.

<details>
<summary><b>Auth</b></summary>

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/auth/register` | Public | Register and send verification email |
| `POST` | `/auth/verify-email` | Public | Verify email with token |
| `POST` | `/auth/resend-verification` | Public | Resend link (3/hour per email) |
| `POST` | `/auth/login` | Public | Customer login (10 attempts / 15 min) |
| `POST` | `/auth/forgot-password` | Public | Send reset link |
| `POST` | `/auth/reset-password` | Public | Set a new password |
| `GET` | `/auth/me` | Authenticated | Current user (including saved phone & address) |
| `PATCH` | `/auth/me` | Authenticated | Update name, phone, and saved delivery address |
| `PATCH` | `/auth/password` | Authenticated | Change password (verifies current password) |

</details>

<details>
<summary><b>Menu, orders & payments</b></summary>

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/varieties` | Public | Signature pizzas |
| `GET` | `/inventory/options` | Customer | Bases, sauces, cheeses, vegetables for the builder |
| `POST` | `/orders/quote` | Customer | Server-side price quote |
| `POST` | `/orders/checkout` | Customer | Create order + Razorpay order |
| `POST` | `/payments/verify` | Customer | Verify payment signature, confirm order |
| `POST` | `/payments/webhook` | Razorpay | Signed webhook (raw body) |
| `GET` | `/orders/my` | Customer | Order history |
| `GET` | `/orders/:id` | Customer | Single order (own orders only) |

</details>

<details>
<summary><b>Admin</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/admin/auth/login` | Admin login |
| `GET` | `/admin/inventory` | List inventory (filter by `category`) |
| `POST` | `/admin/inventory` | Create inventory item |
| `PATCH` | `/admin/inventory/:id` | Update name, price, threshold, active flag |
| `PATCH` | `/admin/inventory/:id/stock` | `set` or `adjust` stock with an optional reason |
| `GET` | `/admin/inventory/:id/logs` | Stock change history |
| `GET` | `/admin/orders` | List orders (`status`, `search`, `page`, `limit`) |
| `GET` | `/admin/orders/:id` | Order detail |
| `PATCH` | `/admin/orders/:id/status` | Advance order status |

</details>

### Real-time events (Socket.IO)

Connect with `auth: { token: <JWT> }`. Admins join the `admins` room; customers join their own private room.

| Event | Sent to | Payload |
|-------|---------|---------|
| `order:created` | Admins | `orderId`, `orderNumber`, `customerName`, `totalPaise`, `createdAt` |
| `order:status-updated` | Order owner + admins | `orderId`, `orderNumber`, `status`, `updatedAt` |

---

## 🖥️ Frontend Routes

| Route | Access | Page |
|-------|--------|------|
| `/` | Public | Landing page |
| `/register` · `/login` | Guest | Sign up / sign in |
| `/verify-email` | Public | Email verification |
| `/forgot-password` · `/reset-password` | Public | Password recovery |
| `/terms` · `/payment-terms` | Public | Legal pages |
| `/dashboard` | Customer | Menu and active/past orders |
| `/build` | Customer | Custom pizza builder |
| `/cart` → `/checkout` | Customer | Cart and Razorpay checkout (auto-fills saved address) |
| `/profile` | Customer | Edit name/address, change password, full order history |
| `/order-confirmation/:id` · `/orders/:id` | Customer | Confirmation and live tracking |
| `/admin/login` | Public | Admin sign in |
| `/admin/orders` · `/admin/inventory` | Admin | Order board and inventory manager |

---

## 🧪 Testing & Linting

From the repo root:

```bash
# Server — Jest + Supertest + in-memory MongoDB
npm run server:test
npm --prefix server run test:coverage
npm run server:lint

# Client — Vitest + React Testing Library
npm run client:test
npm run client:lint

# Production build of the client
npm run client:build
```

Server tests run against `mongodb-memory-server`, so they don't touch your development database.

### All root scripts

| Script | Description |
|--------|-------------|
| `npm run server` | API with hot reload (nodemon) |
| `npm run server:start` | API in production mode |
| `npm run server:seed` | Seed admin, inventory, and pizza varieties |
| `npm run server:test` / `server:lint` | Test / lint the API |
| `npm run client` | Vite dev server |
| `npm run client:build` | Production bundle in `client/dist` |
| `npm run client:test` / `client:lint` | Test / lint the frontend |

---

## 📌 Assumptions & Defaults

- **Currency is INR.** All money is stored and computed as **integer paise** to avoid floating-point errors.
- **GST (5%)** and the **delivery fee (₹30 / 3000 paise)** are configurable via `GST_RATE` and `DELIVERY_FEE_PAISE`.
- **Admins** live in the `User` collection with `role: 'admin'` and are created **only by the seed script** — there is no public admin signup.
- **Custom pizzas** allow 0–6 vegetables; each cart line allows quantity **1–10**, and an order can hold up to 20 lines.
- **Order statuses move strictly forward** (`ORDER_RECEIVED` → `IN_KITCHEN` → `SENT_TO_DELIVERY`).
- **Stock is deducted atomically** inside a MongoDB transaction, on **confirmed payment only**.
- **Unpaid orders** still in `PAYMENT_PENDING` after 30 minutes are auto-cancelled (checked every 15 minutes).
- **Cron schedules and order-number dates** use the `Asia/Kolkata` timezone.
- **JWTs** use `HS256` and expire after 1 hour by default.
- **Passwords** need 8+ characters with at least one uppercase letter, one lowercase letter, and one digit.

---

## 🛣️ Roadmap

- [ ] Refresh tokens / silent session renewal
- [ ] Order cancellation and refunds from the admin panel
- [ ] Delivery partner assignment and live location
- [ ] Coupons and promo codes
- [x] Cloud deployment setup (Render + MongoDB Atlas + Vercel SPA rewrite)
- [ ] CI pipeline running lint and tests on every push

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome.

1. Fork the repo and create a branch: `git checkout -b feat/your-feature`
2. Make your changes and run `npm run server:lint && npm run server:test && npm run client:lint && npm run client:test`
3. Commit with a clear message and open a pull request

---

## 👤 Author

**Sumit** — [@Sumit-y88](https://github.com/Sumit-y88)

If you found this project useful, consider giving it a ⭐!
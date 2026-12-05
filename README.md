# Pizza Delivery Platform (MERN + Razorpay Test Mode)

## Backend Setup (Phase 1–7 Complete)

### Prerequisites
- Node.js 20+ LTS
- MongoDB 6+ running as a replica set (or MongoDB Atlas free tier) so multi-document transactions work.

### Environment Configuration
1. Copy `server/.env.example` to `server/.env`:
   ```bash
   cp server/.env.example server/.env
   ```
2. Update `MONGODB_URI`, `JWT_SECRET` (32+ chars), `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, and SMTP settings as needed.

### Install, Seed, and Run
```bash
npm --prefix server install
npm run server:seed
npm run server
```

### Default Admin Seed Credentials
- Email: `admin@pizzaapp.test` (from `ADMIN_SEED_EMAIL`)
- Password: `ChangeMe123` (from `ADMIN_SEED_PASSWORD`)

### Testing & Linting
```bash
npm run server:test
npm --prefix server run test:coverage
npm run server:lint
```

### API Documentation
See `server/docs/openapi.yaml` for the full OpenAPI 3.0 specification.

### Local Razorpay Webhook Testing
Use `ngrok http 5000` and configure `https://<your-ngrok-domain>/api/payments/webhook` in the Razorpay Test Dashboard with `RAZORPAY_WEBHOOK_SECRET`.

### Assumptions & Defaults (PRD Section 21)
- Currency is INR; all money is stored and computed in integer paise.
- GST (5%) and delivery fee (₹30 / 3000 paise) are configurable via `GST_RATE` and `DELIVERY_FEE_PAISE`.
- Admins live in the `User` collection with `role: 'admin'` and are created only by the seed script.
- Custom pizzas allow 0 to 6 vegetables; each cart line allows quantity 1 to 10.
- Order statuses move strictly forward (`ORDER_RECEIVED` -> `IN_KITCHEN` -> `SENT_TO_DELIVERY`).
- Stock is deducted atomically inside a MongoDB transaction on confirmed payment only.
- Cron schedules and order number dates use the `Asia/Kolkata` timezone.
- JWT lifetime is 1 hour (`HS256`).

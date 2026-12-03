# Our Minku deployment

## Requirements
- PostgreSQL 14+
- Node.js 20+
- Razorpay account for real coin purchases

## 1. Configure environment
Copy `.env.example` to `.env.local` and set `DATABASE_URL`, `ADMIN_JWT_SECRET`, `ANONYMOUS_SESSION_SECRET`, and the Razorpay values.

## 2. Database
```bash
npm install
npx prisma migrate dev --name init
npm run db:seed
```
For production:
```bash
npx prisma migrate deploy
npm run db:seed
```
The seed only initializes one World and only seeds products if the product table is empty. It never replaces an existing world.

## 3. Run
```bash
npm run dev
```
Production:
```bash
npm run build
npm start
```

## 4. Razorpay webhook
Point your Razorpay webhook at `https://<your-domain>/api/coins/webhook` and subscribe it to `payment.captured`, `order.paid` and `payment.failed`. Set `RAZORPAY_WEBHOOK_SECRET` in the environment. The endpoint verifies the `x-razorpay-signature` header and credits coins idempotently, so it is safe even when it arrives after the browser callback.

## Important external setup
- Purchase data requires a PostgreSQL connection.
- Razorpay credentials and webhook signing secret are intentionally not included.
- Anonymous polling and real-time multi-device updates require the deployed database and server.
- Backups should be enabled on the PostgreSQL provider. Never rely on browser storage.

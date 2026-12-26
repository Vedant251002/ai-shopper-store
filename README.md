# AI Shopping Store: Fernway Market

**Live demo:** coming soon

A complete online store with a built-in **AI shopper**. Customers describe what they need in their own words and receive the right product, with a clear reason, in seconds. The store owner gets a dashboard showing sales, stock and exactly what shoppers are asking for.

The demo brand is *Fernway Market*, a general store with 80 products across six departments: clothing and shoes, electronics and gadgets, home and kitchen, beauty and personal care, sports and outdoors, and kids and toys. Every part of the store works: browsing, filtering, comparing, the cart, discount codes, checkout, order confirmation, customer accounts and the owner's admin area. The same store can be set up for a fashion boutique, an electronics shop, a homeware brand, a beauty retailer, a sports shop or a toy store.

![A shopper asks the AI shopper for noise-cancelling headphones, adds them to the cart and checks out](docs/screenshots/demo.gif)

---

## What it does

**For shoppers**

- Browse 80 products with search, sorting and filters that change with the department: clothing and shoe sizes for fashion, battery life and noise cancelling for electronics, dishwasher-safe and non-stick for the kitchen, vegan and fragrance-free for beauty, and age ranges for toys.
- View each product with its sizes, colours, live stock level, full specifications and reviews.
- Compare up to three products side by side on the details that matter for that kind of product; the best value in each row is highlighted.
- Ask the **AI shopper** questions such as:
  - "Noise-cancelling headphones under $100"
  - "A birthday gift for my dad under $50"
  - "Waterproof running shoes in size 9"
  - "Something for a 6 year old who loves building"
  - "A laptop bag that fits a 15 inch laptop"
  - "A non-stick pan that's dishwasher safe"
  - "Vegan moisturizer for sensitive skin"
  - "Compare the Aurora Pro and the Aurora Lite"
  - "Where is my order FW-1042?"
- Refine the answer naturally: "cheaper", "something bigger", "in black?", "do you have it in medium?".
- Check out with a delivery address and discount codes, then receive an order number.
- Create an account to see order history.

**For the store owner**

- A dashboard with revenue for today, the last 7 days and the last 30 days, average order value, a daily sales chart, top products, sales by department and low-stock alerts.
- How many AI-shopper conversations led to an order, and the revenue they produced.
- Order management: Paid → Packed → Shipped → Delivered, or Cancelled (items go back into stock automatically).
- Product management: add or edit products with the specifications of their department, sizes, colours, prices and stock, with a record of every stock change.
- A customer list with total spend.
- **"What shoppers ask"**: the most common questions, and the questions the AI shopper could not answer, such as products the store does not sell yet. This is a direct source of ideas for new products and policies.

## Screenshots

| | |
|---|---|
| ![Home page](docs/screenshots/home.png) Home page showing every department | ![Shop page](docs/screenshots/shop.png) Shop with search, filters and sorting |
| ![Electronics filters](docs/screenshots/shop-electronics.png) Filters that fit the department (here: noise cancelling) | ![Product page](docs/screenshots/product.png) Product page with colours, stock and specifications |
| ![AI shopper](docs/screenshots/ai-shopper.png) The AI shopper choosing gifts across departments | ![AI shopper comparing](docs/screenshots/ai-shopper-compare.png) The AI shopper comparing two pairs of headphones |
| ![Order status in chat](docs/screenshots/ai-shopper-order-status.png) Order status, checked by order number and email | ![Compare page](docs/screenshots/compare.png) Side-by-side comparison on the right specifications |
| ![Cart](docs/screenshots/cart.png) Cart with a discount code | ![Checkout](docs/screenshots/checkout.png) Checkout with the clearly marked demo payment |
| ![Order confirmation](docs/screenshots/order-confirmation.png) Order confirmation | ![Customer account](docs/screenshots/account.png) Customer account with order history |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) Owner dashboard | ![Admin orders](docs/screenshots/admin-orders.png) Order list |
| ![Admin order detail](docs/screenshots/admin-order-detail.png) Order detail with the chat that led to the sale | ![What shoppers ask](docs/screenshots/admin-questions.png) What shoppers ask |
| ![Admin products](docs/screenshots/admin-products.png) Product list with stock | ![Public demo mode](docs/screenshots/admin-demo-mode.png) The public demo: the owner area can be explored but not changed |

<p align="center">
  <img src="docs/screenshots/mobile-home.png" alt="The home page on a phone" width="260">
  <img src="docs/screenshots/mobile-ai-shopper.png" alt="The AI shopper on a phone" width="260">
  <img src="docs/screenshots/mobile-shop.png" alt="The shop on a phone" width="260">
</p>

## Main features

- **AI shopper that only recommends what can be bought.** It reads each product's specifications, sizes, price and stock. It never suggests an item that is out of stock, not available in the requested size, or over the shopper's budget, and it says so honestly when nothing fits.
- **Understands every department.** It knows who a gift is for (a dad, a partner, a 6 year old), the occasion, the activity (running, office, travel, gaming, cooking, hiking), sizes ("medium", "size 9", "15 inch"), colours and must-have features ("waterproof", "noise cancelling", "dishwasher safe").
- **Works without any paid AI service.** The AI shopper runs on its own built-in engine. If an AI provider key is added later, it can make the wording more natural, but the products and prices are still chosen by the store's own engine, so nothing is ever invented.
- **Prices are always checked by the store.** Cart and checkout totals, discount codes and free shipping are calculated by the store's server from current prices, never taken from the shopper's browser.
- **Stock is always accurate.** Stock is reduced the moment an order is placed, an order cannot be placed for more items than are in stock, and cancelling an order puts the items back.
- **Private order lookups.** Order status is shown only when the order number and the email address on the order match.
- **Premium look on every screen size**, from phones to large monitors.

## Try it on your computer

You need [Node.js](https://nodejs.org) version 18 or newer.

```bash
npm install
cp .env.example .env
npx prisma db push
npm run db:seed
npm run dev
```

Then open <http://localhost:3000>. The owner's area is at <http://localhost:3000/admin>.

### Demo logins

- **Customer:** `alex@example.com` with password `demo1234` (has order history, including order **FW-1042**).
- **Admin area:** open by default. To protect it, set `ADMIN_PASSWORD` in the `.env` file; the browser will then ask for a password (any user name).
- **Discount codes:** `WELCOME10` (10% off), `SAVE5` ($5 off orders over $40), `FREESHIP` (free shipping). Orders over $50 ship free automatically.

## Put it online for free

The store is ready to run on **Vercel** (free Hobby plan) with a free **Neon** Postgres database. No code changes are needed.

1. Sign in at [vercel.com](https://vercel.com) and choose **Add New → Project**, then **Import** this GitHub repository.
2. Open the project's **Storage** tab (or the Marketplace), choose **Neon Postgres** and connect it to the project. This adds the database address automatically.
3. Under **Settings → Environment Variables**, add:
   - `DEMO_MODE` = `1` (shows a "Public demo" banner in the owner area and switches off changes there; shopping keeps working)
   - `CRON_SECRET` = any long random text (protects the daily data reset)
   - `SESSION_SECRET` = any long random text (protects customer sign-ins)
   - `ADMIN_PASSWORD` = optional; leave it out so visitors can explore the owner area, or set it to protect that area
4. Click **Deploy** (or **Redeploy** if the first deployment ran before the database was connected).

On the first deployment the store creates its tables and fills them with the demo catalogue, customers and about 60 days of orders. Every day at 04:00 UTC the demo data is reset automatically, so the public demo always looks fresh. Redeploying does not wipe the data. If you change an environment variable later, redeploy for it to take effect.

## Ready for real payments

Checkout currently uses a clearly labelled **demo payment**: no card details are requested and no money is taken. The payment step is built so that a real provider such as Stripe Checkout can be connected through settings, without changing the rest of the store. No payment keys are included.

---

## For developers

- **Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma (SQLite locally, Postgres when `DATABASE_URL` is `postgres://…`), zod, bcryptjs, Vitest.
- **Catalogue model:** `src/lib/catalog-config.ts` defines departments, specification keys (label, unit, which direction is better), the filters per department and size types; products store their specs as JSON. Demo data is in `src/lib/catalog-data.ts`; product images are SVGs generated by `npm run images` into `public/products`.
- **AI shopper:** `src/lib/shopper/engine.ts` (product kinds, recipients, occasions, uses, sizes, colours, required features and spec minimums; spec-based scoring; follow-ups with conversation context; comparisons; order lookup; policy answers). Optional rewording via any OpenAI-compatible API in `src/lib/shopper/llm.ts` (`AI_API_KEY`), discarded if it mentions a price or product the engine did not choose. Try it with `npx tsx scripts/try-shopper.ts "gift for my dad under $50" "cheaper"`.
- **Orders:** `src/lib/orders.ts` (server-side quote, transactional stock reservation, status changes with one-time restock) and `src/lib/pricing.ts`.
- **Database switch:** `scripts/prepare-db.mjs` writes `prisma/postgres/schema.prisma` for Postgres (adding `directUrl` when `DATABASE_URL_UNPOOLED` is set) and regenerates the client only when needed; it runs on install, `dev` and `build`. `npm run vercel-build` pushes the schema, seeds only an empty database (`scripts/seed-if-empty.ts`) and builds. The batched seed (`src/lib/seed.ts`) takes well under a second locally.
- **Hosting safety:** `DEMO_MODE` (`src/lib/demo.ts`) refuses every admin write on the server; `src/lib/limit.ts` holds per-visitor rate limits, hourly caps on orders, accounts and chat messages, and a 16 KB body limit (in memory, per server instance). `/api/cron/reset-demo` reseeds when called with `Authorization: Bearer $CRON_SECRET` (scheduled in `vercel.json`).
- **Auth:** customer sessions are HMAC-signed cookies (`SESSION_SECRET`); the admin area uses HTTP Basic auth in `src/middleware.ts` when `ADMIN_PASSWORD` is set.
- **Checks:** `npm test` (45 Vitest tests on SQLite), `npm run test:pg` (the same tests on Postgres via `TEST_DATABASE_URL`), `npx tsc --noEmit`, `npm run lint`, `npm run build`.

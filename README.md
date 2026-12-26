# AI Shopping Store — Trailhead Bottles & Gear

A complete online store with a built-in **AI shopper**: customers describe what they need in their own words and receive the right product, with a clear reason, in seconds. The store owner gets a dashboard showing sales, stock and exactly what shoppers are asking for.

The demo brand is *Trailhead Bottles & Gear*, a shop selling insulated water bottles, tumblers, kids bottles and accessories. Every part of the store works: browsing, comparing, the cart, discount codes, checkout, order confirmation, customer accounts and the owner's admin area.

![A shopper asks the AI shopper for a hiking bottle, adds it to the cart and checks out](docs/screenshots/demo.gif)

---

## What it does

**For shoppers**

- Browse 24 products with search, filters (category, price, capacity, colour) and sorting.
- View each product with its sizes, colours, live stock level, full specifications and reviews.
- Compare up to three products side by side; the best value in each row is highlighted.
- Ask the **AI shopper** questions such as:
  - "I need something for hiking that keeps water cold all day, under $35"
  - "A leak-proof bottle for my 6 year old"
  - "Compare the Summit and the Ridge"
  - "What's a good gift under $25?"
  - "Where is my order TB-1042?"
- Refine the answer naturally: "cheaper", "something bigger", "in pink?".
- Check out with a delivery address and discount codes, then receive an order number.
- Create an account to see order history.

**For the store owner**

- A dashboard with revenue for today, the last 7 days and the last 30 days, average order value, daily sales chart, top products, sales by category and low-stock alerts.
- How many AI-shopper conversations led to an order, and the revenue they produced.
- Order management: Paid → Packed → Shipped → Delivered, or Cancelled (items go back into stock automatically).
- Product management: add or edit products, prices, sizes, colours and stock, with a record of every stock change.
- A customer list with total spend.
- **"What shoppers ask"**: the most common questions, and the questions the AI shopper could not answer — a direct source of ideas for new products and policies.

## Screenshots

| | |
|---|---|
| ![Home page](docs/screenshots/home.png) Home page with the AI shopper entry | ![Shop page](docs/screenshots/shop.png) Shop with filters and sorting |
| ![Product page](docs/screenshots/product.png) Product page with sizes, colours and stock | ![Compare page](docs/screenshots/compare.png) Side-by-side comparison |
| ![AI shopper](docs/screenshots/ai-shopper.png) The AI shopper recommending products | ![AI shopper comparing](docs/screenshots/ai-shopper-compare.png) The AI shopper comparing two bottles |
| ![Order status in chat](docs/screenshots/ai-shopper-order-status.png) Order status, checked by order number and email | ![Cart](docs/screenshots/cart.png) Cart with a discount code |
| ![Checkout](docs/screenshots/checkout.png) Checkout with the clearly marked demo payment | ![Order confirmation](docs/screenshots/order-confirmation.png) Order confirmation |
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) Owner dashboard | ![Admin orders](docs/screenshots/admin-orders.png) Order list |
| ![Admin order detail](docs/screenshots/admin-order-detail.png) Order detail with the chat that led to the sale | ![What shoppers ask](docs/screenshots/admin-questions.png) What shoppers ask |

<p align="center"><img src="docs/screenshots/mobile-ai-shopper.png" alt="The AI shopper on a phone" width="300"></p>

## Main features

- **AI shopper that only recommends what can be bought.** It reads each product's specifications, price and stock. It never suggests an item that is out of stock or over the shopper's budget, and it says so honestly when nothing fits.
- **Works without any paid AI service.** The AI shopper runs on its own built-in engine. If an AI provider key is added later, it can make the wording more natural, but the products and prices are still chosen by the store's own engine, so nothing is ever invented.
- **Prices are always checked by the store.** The cart and checkout totals, discount codes and free shipping are calculated by the store's server from the current prices, never taken from the shopper's browser.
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

- **Customer:** `alex@example.com` with password `demo1234` (has order history, including order **TB-1042**).
- **Admin area:** open in demo mode. To protect it, set `ADMIN_PASSWORD` in the `.env` file; the browser will then ask for a password (any user name).
- **Discount codes:** `WELCOME10` (10% off), `TRAIL5` ($5 off orders over $40), `FREESHIP` (free shipping). Orders over $50 ship free automatically.

## Ready for real payments

Checkout currently uses a clearly labelled **demo payment** — no card details are requested and no money is taken. The payment step is built so that a real provider such as Stripe Checkout can be connected through settings, without changing the rest of the store. No payment keys are included.

---

## For developers

- **Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Prisma with SQLite, zod, bcryptjs, Vitest.
- **AI shopper:** `src/lib/shopper/engine.ts` (intent detection, budget/capacity/use-case parsing, spec-based scoring, follow-ups with conversation context, comparisons, order lookup, policy answers). Optional rewording via any OpenAI-compatible API in `src/lib/shopper/llm.ts` (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`); the reply is discarded if it mentions a price or product the engine did not select. Conversations are logged to the database.
- **Orders:** `src/lib/orders.ts` (server-side quote, transactional stock reservation, status transitions with one-time restock) and `src/lib/pricing.ts` (totals and discount codes).
- **Payments:** `src/lib/payments.ts` defines a provider interface; the demo provider is the default and `PAYMENT_PROVIDER=stripe` selects a placeholder to implement.
- **Auth:** customer sessions are HMAC-signed cookies (`SESSION_SECRET`, with a development fallback); the admin area uses HTTP Basic auth in `src/middleware.ts` when `ADMIN_PASSWORD` is set.
- **Data:** `prisma/seed.ts` creates the catalog, a demo customer and about 60 days of orders and chats from a fixed random seed. Product images are SVG illustrations generated by `npm run images` into `public/products`.
- **Checks:** `npm test` (28 Vitest tests), `npx tsc --noEmit`, `npm run lint`, `npm run build`. Try the engine from the terminal with `npx tsx scripts/try-shopper.ts "a bottle for the gym under $30" "cheaper"`.

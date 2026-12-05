# PartsPantas

Spare-part prices from many shops, in one tap. A mobile-friendly web app for a
part-time mechanic: pick a car and a part, the app asks all matching shops
through a Telegram bot at the same time, replies are collected into a
comparison table, and one tap places the order.

## Stack

- **Next.js 15** (App Router) + TypeScript + Tailwind CSS
- **Drizzle ORM** with the libsql driver: a local SQLite file
  (`data/app.db`) in development, **Turso** (hosted SQLite) in production —
  same code, switched by `DATABASE_URL`
- **Telegram Bot API** called with plain `fetch` (no bot framework)

## Setup

```bash
npm install
cp .env.example .env    # then fill in the values (below)
npm run db:migrate      # create tables
npm run seed            # sample cars, parts, 3 shops (safe to re-run)
npm run dev             # http://localhost:3000
```

Log in with `APP_PASSWORD`.

## Environment variables

| Variable | What it is |
|---|---|
| `TELEGRAM_BOT_TOKEN` | token from @BotFather |
| `TELEGRAM_BOT_USERNAME` | bot username without @ (builds join links) |
| `TELEGRAM_WEBHOOK_SECRET` | random string; Telegram echoes it in the `X-Telegram-Bot-Api-Secret-Token` header |
| `APP_PASSWORD` | the login password |
| `SESSION_SECRET` | random string; signs the session cookie |
| `APP_URL` | public base URL, e.g. `https://xxx.vercel.app` |
| `DATABASE_URL` / `DATABASE_AUTH_TOKEN` | Turso only; empty locally |

Generate random secrets with `openssl rand -hex 32`.

## Telegram setup

1. Message **@BotFather** in Telegram → `/newbot` → follow the prompts (e.g.
   `PartsPantasBot`). Copy the token into `TELEGRAM_BOT_TOKEN` and the
   username (without @) into `TELEGRAM_BOT_USERNAME`.
2. After deploying, register the webhook:

   ```bash
   APP_URL=https://your-app.vercel.app npm run set-webhook
   ```

## How a shop joins

Open **/shops** in the app. Each shop has a join link
(`https://t.me/<bot>?start=<code>`) with a QR code. Send it to the shop —
they open it in Telegram, press **Start**, and the shop shows as connected.
Until then the shop is "Not connected" and cannot be sent requests.

## The flow

1. **New request** — pick make → model → year, category → part (or "Other"
   + free text), optional note. Shops tagged with the category are
   auto-ticked; untick any you don't want.
2. **Send** — every ticked, connected shop gets a Telegram message asking
   for stock and price, with a **"Tiada stok / No stock"** button.
3. **Replies** — a reply containing a price (e.g. "RM180 ori") becomes a
   quote; the comparison table sorts cheapest-first and highlights it.
   "No stock" shops are listed separately.
4. **Chat** — each shop has a chat thread on the request page; messages
   relay both ways (the page polls every 5 seconds).
5. **Order** — confirm on a quote and the shop receives the order
   confirmation; the request is marked ordered.

## Deploy (Vercel + Turso)

1. Create a Turso database; put its URL and auth token in
   `DATABASE_URL` / `DATABASE_AUTH_TOKEN`.
2. Push to GitHub and import the repo in Vercel; set all env vars from the
   table above (with `APP_URL` set to the deployment URL).
3. Apply the schema once: `DATABASE_URL=... npx drizzle-kit push`.
4. Run `npm run set-webhook` (locally with the production env vars, or via
   the Turso/Vercel CLI).
5. Optional: seed once with the production env vars, `npm run seed`.

## Notes

- There is exactly one user (the client) with a shared password; shops never
  log in to the web app.
- Prices are parsed from reply text: "RM" followed by a number first, else
  the first standalone number between 5 and 50000. Full text is always kept.
- The bot token never appears in the repo, logs, or the browser.

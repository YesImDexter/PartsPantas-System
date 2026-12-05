# PartsPantas

Spare-part prices from many shops, in one tap. A desktop web app for a
part-time mechanic: pick a car and a part, the app asks all matching shops
through a Telegram bot at the same time, replies are collected into a
comparison table, and one tap places the order.

## Stack

- **Next.js 15** (App Router) + TypeScript + Tailwind CSS
- **Drizzle ORM** with the libsql driver: a local SQLite file
  (`data/app.db`) in development, **Turso** (hosted SQLite) in production —
  same code, switched by `DATABASE_URL`
- **Telegram Bot API** called with plain `fetch` (no bot framework)

## Initial setup

The Telegram bot already exists. Ask Sabrina for the `.env` file; it has the
bot token, password and secrets.

1. Clone and install:

   ```bash
   git clone https://github.com/YesImDexter/PartsPantas-System.git
   cd PartsPantas-System
   npm install
   ```

2. Put the `.env` file from Sabrina in the project root (next to
   `package.json`). For working locally, leave `DATABASE_URL` and
   `DATABASE_AUTH_TOKEN` empty so you get your own local database.
3. Create the database and add the sample data:

   ```bash
   mkdir -p data
   npm run db:migrate
   npm run seed
   ```

4. Start the app:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000 and log in with `APP_PASSWORD` from `.env`.
   The app works now; the next steps are only needed to send and receive
   Telegram messages.

5. **Connect the bot to your laptop with ngrok.** Telegram can't reach
   `localhost`, so it needs a public https address. In a new Terminal tab,
   separate from the one running `npm run dev`:

   ```bash
   brew install ngrok - MacOS
   winget install Ngrok.Ngrok - Windows
   ```

   Sign up free at [ngrok.com](https://ngrok.com), copy your authtoken from
   the dashboard, then:

   ```bash
   ngrok config add-authtoken YOUR_NGROK_TOKEN
   ngrok http 3000
   ```

   Use the port your dev server runs on. Leave that window open.
6. Copy the `https://….ngrok-free.app` address next to **Forwarding** into
   `APP_URL` in `.env` (no trailing slash), then stop and restart
   `npm run dev`.
7. In the app, open **Telegram config** at the bottom of the sidebar and
   press **Set webhook**. The webhook status should read **Set to this app**
   with no last error.

**Things to know about the webhook**

- The free ngrok address changes every time you restart ngrok. When it
  does, update `APP_URL`, restart `npm run dev` and press **Set webhook**
  again.
- Everyone shares one bot, and a bot has only one webhook. Pressing
  **Set webhook** points the bot at **your** laptop, so the others stop
  receiving messages until they set it back. Agree who is testing.
- Shops connect per database. With your own local database, a shop must
  open its **Join link** (on **Shops**) and press **Start** again before it
  can get requests from your copy.

### Test it end to end

1. On **Shops**, click **Join link** on a shop and open the link or scan the
   QR code with your phone. Press **Start** in Telegram; the shop now shows
   as **Connected**.
2. Create a **New request** for a category that shop sells and send it.
3. Reply to the bot's message from your phone with a price, e.g. `RM180 ori`.
4. Open the request in the app; the quote appears in the comparison table.

### Start over with clean sample data

```bash
npm run db:reset
```

This deletes **all** data (requests, quotes, messages, shops, manufacturers, models,
parts, categories), then runs the seed again. It asks you to type `RESET`
first; add `-- --yes` to skip the question. The same action is the
**Clean seed** button on the **Database config** page. Shops will need to
join the Telegram bot again afterwards.

All the `npm run` database scripts read `.env` the same way the app does, so
they act on whichever database `DATABASE_URL` points to.

Run only one `npm run dev` at a time. Several dev servers in the same folder
share the `.next` build folder and can hang each other.

## Pages

| Page | What it does |
|---|---|
| `/` | Dashboard: recent requests; **New request** opens the request form in a dialog |
| `/requests/[id]` | Quote comparison, chat with each shop, place the order |
| `/shops` | Shops table: add, edit, delete, Telegram join link and QR code |
| `/manufacturers`, `/models`, `/parts`, `/categories` | One table each, with add, edit and delete in a dialog |
| `/database` | Database config: local file or Turso, rows per table, **Clean seed** |
| `/templates` | Message templates: edit every bot message, with placeholders and a live preview |
| `/telegram` | Telegram config: bot status, webhook status and set/reset, which env vars are set |

## Environment variables

All of these come in the shared `.env`; you normally only change `APP_URL`.

| Variable | What it is |
|---|---|
| `TELEGRAM_BOT_TOKEN` | the bot token |
| `TELEGRAM_BOT_USERNAME` | bot username without @ (builds join links) |
| `TELEGRAM_WEBHOOK_SECRET` | random string; Telegram echoes it in the `X-Telegram-Bot-Api-Secret-Token` header |
| `APP_PASSWORD` | the login password |
| `SESSION_SECRET` | random string; signs the session cookie |
| `APP_URL` | public base URL: your ngrok address locally, the Vercel address live |
| `DATABASE_URL` / `DATABASE_AUTH_TOKEN` | Turso only; empty locally |

### Making a random string

`TELEGRAM_WEBHOOK_SECRET` and `SESSION_SECRET` just need to be long random
strings. Generate one per variable with:

```bash
openssl rand -hex 24
```

It prints something like `3f9c1a...` (48 characters). Paste each into
`.env`:

```bash
TELEGRAM_WEBHOOK_SECRET=paste-the-first-random-string-here
SESSION_SECRET=paste-a-second-random-string-here
```

Everyone using the shared `.env` should keep the same values. If you
change `TELEGRAM_WEBHOOK_SECRET`, press **Set webhook** again; changing
`SESSION_SECRET` logs everyone out.

## How a shop joins

Open **/shops** in the app and click **Join link** on a shop to get its link
(`https://t.me/<bot>?start=<code>`) and QR code. Send it to the shop —
they open it in Telegram, press **Start**, and the shop shows as connected.
Until then the shop is "Not connected" and cannot be sent requests.

## The flow

1. **New request** — pick manufacturer → model → year, category → part (or "Other"
   + free text), optional note. Shops tagged with the category are
   auto-ticked; untick any you don't want.
2. **Send** — every ticked, connected shop gets a Telegram message asking
   for stock and price, with a **"Tiada stok / No stock"** button.
3. **Replies** — a reply containing a price (e.g. "RM180 ori") becomes a
   quote; the comparison table sorts cheapest-first and highlights it.
   "No stock" shops are listed separately.
4. **Chat** — each shop has a chat thread on the request page; messages
   relay both ways (the page polls every 5 seconds).
5. **Order** — confirm on a quote, optionally with a pickup date and time,
   and the shop receives the order confirmation (with the pickup when set);
   the request is marked ordered. On the request page, shops that haven't
   replied yet are highlighted in amber.

## Owner alerts

The bot can message the shop owner on Telegram when a shop replies (with
the price, the chat text, or "no stock") and when an order is confirmed.

Telegram bots can't start a chat with a phone number, so the owner connects
once:

1. Open **Telegram config** and click **Create owner link** in
   **Owner alerts**.
2. Open the link (or scan the QR code) on the owner's phone and press
   **Start**. The bot replies to confirm.
3. Refresh the page; it shows the owner as connected. **Send test alert**
   checks it works.

The link works once; create a new one to connect a different account.
Each kind of alert can be switched off there, the phone number field is
for your records only, and the alert wording is editable under
**Message templates**. Alerts include a link to the request when `APP_URL`
is set.

## Message templates

Everything the bot says is editable on **Message templates** in the sidebar
(price request, no stock button and reply, order confirmation, join
messages). Changes apply to the next message sent; **Reset to default**
restores the original wording.

- `{car}`, `{model}`, `{year}`, `{part}`, `{note}`, `{shop}`, `{price}`,
  `{pickup}`, `{pickup_date}`, `{pickup_time}`, and for owner alerts
  `{reply}`, `{link}` and `{owner}`, are filled in when the
  message is sent. Click a chip to insert one.
- Text inside `[[ ... ]]` is only sent when every placeholder in it has a
  value. The default order message uses `[[\nPickup: {pickup}]]`, so the
  pickup line disappears when no pickup was chosen.

Saved templates live in the `message_templates` table and owner settings
in `settings`; **Clean seed** keeps both.

## Live site (Turso + Vercel)

1. Install the Turso CLI and log in:

   ```bash
   brew install tursodatabase/tap/turso
   turso auth login
   ```

2. Create the database:

   ```bash
   turso db create partspantas
   ```

3. Get its URL and an auth token:

   ```bash
   turso db show partspantas --url
   turso db tokens create partspantas
   ```

4. Put them in `.env` as `DATABASE_URL` and `DATABASE_AUTH_TOKEN`, then
   create the tables and seed the live database:

   ```bash
   npm run db:migrate
   npm run seed
   ```

   The scripts load `.env` like the app does, so with `DATABASE_URL` set
   these commands target Turso instead of the local file. Clear the two
   variables again to go back to local development.
5. In Vercel, add the same environment variables (all of them from the table
   above, with `APP_URL` set to the deployment URL) under **Settings →
   Environment Variables**, then redeploy.
6. Register the Telegram webhook: open **Telegram config** in the app and
   click **Set webhook**, or run `npm run set-webhook` with the production
   env vars.

## Notes

- There is exactly one user (the client) with a shared password; shops never
  log in to the web app.
- Prices are parsed from reply text: "RM" followed by a number first, else
  the first standalone number between 5 and 50000. Full text is always kept.
- The bot token never appears in the repo, logs, or the browser.

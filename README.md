# B14 Hub Orders

A small, low-cost order system for farm produce in Kenya. **Customers** browse what is available and send an order on WhatsApp. **Farmers** keep stock, prices and photos up to date from a very simple page. **B14 Hub (admin)** sees orders, which products are moving, and what customers say.

Status: pilot. This is the public showcase copy. It runs in **demo mode** (no real data, nothing leaves your browser).

## Who uses it

| User | Page | What they do |
|---|---|---|
| Customer | `public/index.html` | Open a group, flip a card for details, enter an amount or quantity, send the order on WhatsApp |
| Farmer | `public/farmer.html` | Sign in, update availability, count, price, description, photos (own products only) |
| B14 Hub admin | `public/admin.html` | Sign in, manage all items, orders, insights, comments |

The customer page has no sign-in link. In a real deployment the farmer and admin links are shared privately.

## How it fits together

```mermaid
flowchart LR
  C["Customer phone"] -->|browse and order| W["Order page"]
  F["Farmer phone"] -->|sign in, update stock and photos| FP["Farmer page"]
  A["B14 Hub admin"] -->|orders and insights| AP["Admin page"]
  W --> S[("Supabase: Auth, Database, Storage")]
  FP --> S
  AP --> S
  W -->|order text| WA["WhatsApp"]
  WA --> A
```

```mermaid
sequenceDiagram
  actor Cu as Customer
  participant W as Order page
  participant DB as Supabase
  participant WA as WhatsApp
  actor Ad as Admin
  Cu->>W: open page
  W->>DB: read items (public key)
  DB-->>W: items, status, price, photos
  Cu->>W: choose items and tap send
  W->>W: check minimums, hours, quantities
  W->>WA: open chat with the order text
  W->>DB: save order as new
  Ad->>WA: read order, confirm price and time
  Ad->>DB: mark order completed
```

## Live demo

Demo link: [add your Vercel demo address here]. Try the order page, then `/farmer.html` and `/admin.html`. In demo mode there is no sign-in: edits and orders stay in your own browser.

## Quick start (local, no accounts needed)

Open a terminal **inside the project folder** (the one that contains `public`, `docs` and `tests`). If the folder name has a space, put quotes around the path.

```bash
cd "path/to/b14-hub-orders"
ls public        # must list: admin.html config.js farmer.html guide.html index.html
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Open `http://localhost:8080/` (customer), `http://localhost:8080/farmer.html`, `http://localhost:8080/admin.html`. The server keeps running in that terminal; stop it with Ctrl+C.

To run the tests, open a **second** terminal in the same folder (or stop the server first): `node tests/app.test.js` (needs Node 18 or newer). `--bind 127.0.0.1` means only your own computer can reach the server.

With no settings in `public/config.js` the app runs in **demo mode**: everything is stored only in your own browser, so you can try all three pages safely. Full steps for going live: [docs/08-local-github-vercel-guide.md](docs/08-local-github-vercel-guide.md).

## Project layout

```
public/      the website (this is the only folder that is published)
supabase/    setup.sql: tables, security rules, photo bucket
docs/        lifecycle documents, threat model, AI policy, runbook
tests/       automated tests (node tests/app.test.js)
vercel.json  hosting settings and security headers
```

## Documents

| # | Document |
|---|---|
| 01 | [Problem and scope](docs/01-problem-and-scope.md) |
| 02 | [Requirements](docs/02-requirements.md) |
| 03 | [Architecture and diagrams](docs/03-architecture.md) |
| 04 | [Threat model](docs/04-threat-model.md) |
| 05 | [AI policy and limits](docs/05-ai-policy-and-limits.md) |
| 06 | [Testing and release](docs/06-testing-and-release.md) |
| 07 | [Operations runbook](docs/07-operations-runbook.md) |
| 08 | [Local, GitHub and Vercel guide](docs/08-local-github-vercel-guide.md) |
| 09 | [Farmer meeting plan](docs/09-farmer-meeting-plan.md) |

## Security in one paragraph

All access rules live in the database (row level security), not in the web pages. Visitors can read items and add a *new* order; they cannot read orders or change anything. A farmer can change only their own products. Only admin can read orders. Nothing secret is stored in the code. See the [threat model](docs/04-threat-model.md) for every known risk and what is still to do.

## Known limits

- Orders are confirmed by a person on WhatsApp. The site does not take payments.
- Prices and stock shown are what the farmer last entered, not a live count.
- Supabase free projects can pause when unused, and Vercel's free plan is for non-commercial use only. Details in the [runbook](docs/07-operations-runbook.md).

All rights reserved by B14 Hub.

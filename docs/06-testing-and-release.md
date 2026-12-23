# 06. Testing and release

## Lifecycle we follow

```mermaid
flowchart LR
  P["Problem"] --> R["Requirements"] --> D["Design"] --> B["Build with AI help"] --> T["Test"] --> V["Review"] --> L["Release"] --> O["Operate"] --> LN["Learn from farmers and customers"] --> P
```

| Stage | What we do | Evidence |
|---|---|---|
| Problem | Write it down, with real observations | 01 |
| Requirements | Numbered, with acceptance examples | 02 |
| Design | Diagrams and who-can-do-what | 03 |
| Build | Small steps, AI-assisted under the rules in 05 | Git commits |
| Test | Automated tests plus manual checks below | This file |
| Review | Checklist in 05 section 3 | Commit notes |
| Release | Push to `main`, Vercel publishes | Release checklist |
| Operate | Weekly routine and incident steps | 07 |
| Learn | Farmer and customer feedback, order insights | Meeting notes, Insights tab |

## Environments

| Environment | What it is | Data |
|---|---|---|
| Local | `python3 -m http.server` on your laptop. Blank config = demo mode | Stored only in your browser |
| Demo | `demo` branch, blank config, for the portfolio | Visitors' own browser only |
| Live | `main` branch, config filled in | Real Supabase project |

## Automated tests

Run `node tests/app.test.js` (Node 18+). It covers:

- Order rules: minimums, whole quantities, stock caps, out of stock, hours, delivery area, WhatsApp message text, order record.
- Item forms: validation, limits, photo and description rules.
- Insights, comments export (no names or phones), CSV export and formula safety.
- Sign-in, roles and password change against a stand-in server.
- Each page's own script in a sandbox: groups, flip cards, sample images, carousel, farmer and admin panels, role gates, no staff links on the customer page.
- Repository checks: no passwords or key-like strings committed, `config.js` blank, only `public/` served.

All tests must pass before every commit.

## Manual checks on the real setup (before sharing with farmers)

| # | Check | Expected |
|---|---|---|
| M1 | Open the live customer page on a phone | Groups open, cards flip, sample images show, no staff links |
| M2 | Sign in as AK on `farmer.html` | Only AK products; admin page refuses AK |
| M3 | AK changes a price and adds a photo, saves. Keep the customer page open on another phone | Within about a minute both appear without reloading; "updated" date changes |
| M3b | As AK, add a photo (camera and gallery), crop it, save; as a customer tap the photo | Photo appears on the card back and in the slideshow; tapping opens a popup |
| M3c | As AK, change the smallest order for spinach to 60 | The customer page says "Minimum KES 60"; an order of 50 is refused |
| M4 | AK changes her own password, signs out, signs in again | Works with the new password only |
| M5 | Place a test order as a customer | WhatsApp opens with the text; order appears in admin, Orders |
| M6 | Mark it completed | Appears in Insights |
| M7 | Security tests S1 to S5 in 04 | All refused |
| M8 | `/README.md`, `/docs/`, `/supabase/setup.sql` on the live site | All 404 |
| M9 | Phone with slow data | Page usable; photo upload works |
| M10 | Watch a farmer do M3 without help | Note every place she hesitates |

## Release checklist

- [ ] Tests pass.
- [ ] Review checklist (05) done.
- [ ] `public/config.js` has the public key only.
- [ ] If `setup.sql` changed: re-run security tests.
- [ ] Commit message says what changed and if AI helped.
- [ ] Push; wait for the Vercel deployment to finish; run M1 to M3.

## Rollback

In Vercel, open Deployments and promote the previous good deployment, or run `git revert <commit>` and push. A database change cannot be undone by Vercel: keep the old SQL and an export of the tables before changing rules.

## Continuing to test as we upgrade

Every new feature gets: a requirement line (02), a threat check (04), a test, and a farmer try-out. Keep a short feedback log (09).

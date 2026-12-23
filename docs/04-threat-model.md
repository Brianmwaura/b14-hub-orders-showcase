# 04. Threat model

Goal: **map every threat area, fix the cheap ones now, and know the rest.** No system is unhackable. This document lists what can go wrong, what already prevents it, and what is still to do.

Method: STRIDE (Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege) over the trust boundaries in [03](03-architecture.md), plus supply chain, legal and AI-specific risks.

## Assets (what we protect)

| Asset | Why it matters | Sensitivity |
|---|---|---|
| Customer names, phones, places | Personal data, legal duty | High |
| Admin and farmer accounts | Control of everything | High |
| Orders and sales history | Business information | Medium |
| Product data, prices, photos | Trust and accuracy | Medium |
| Source code and settings | Could reveal mistakes or keys | Medium |
| Availability of the site | Orders and reputation | Medium |

## Who might attack, or cause harm by accident

Curious customer, bot or spammer, a competitor, someone who gets a farmer's phone, a phisher pretending to be B14 Hub, a mistake by us (wrong setting, deleted data), a compromised laptop, and a flawed AI-written change.

## Threat register

Status: **Done** (in the code or SQL), **Partly**, **To do** (manual setting or future work), **Accepted** (known, chosen).

| ID | Threat | STRIDE | Impact | What prevents it now | Status | Next step |
|---|---|---|---|---|---|---|
| T01 | Weak or shared passwords (current ones were typed in a chat) | S | High | Farmers can change their own password; no sign-up | To do | Everyone sets a strong password (12+ characters) at first login; never send passwords in groups |
| T02 | Password guessing | S | Med | Supabase auth has built-in rate limits (check the dashboard) | Partly | Strong passwords; watch Auth logs |
| T03 | Stolen sign-in token (shared phone, script injection) | S | High | Token kept only for the browser session; all output is escaped; CSP header | Partly | Always tap Sign out on shared phones; test CSP in a real browser |
| T04 | Takeover of GitHub, Vercel or Supabase account | S/E | High | None yet | To do | Turn on two-step sign-in on all three; use a password manager |
| T05 | Fake login page that copies ours | S | Med | Only share official links; guide tells farmers which link to use | Partly | Custom domain later; tell farmers to check the address |
| T06 | One farmer changes another farmer's products | T | Med | Database rule: seller code must match own profile | Done | Run security test S3 |
| T07 | Visitor changes items, orders or roles | T/E | High | No write rules for visitors except a new order | Done | Run security tests S1 to S4 after setup |
| T08 | Database injection | T | High | Browser talks to PostgREST with encoded parameters; no raw SQL from the page | Done | Keep it that way: never build SQL strings |
| T09 | Script injection through product text or customer comments | T/E | High | Every dynamic value is escaped before display; length limits in the database | Done | Keep tests for escaping; review any new template |
| T10 | Spreadsheet formula injection in CSV export | T | Med | Cells starting with = + - @ are neutralised | Done | Tested |
| T11 | Harmful or huge file uploaded as a photo | T/D | Med | Page converts to JPEG; bucket limited to 3 MB and image types | Partly | Run setup.sql (sets limits); check in Storage settings |
| T12 | Customer edits the page to change prices in the order | T | Med | Orders are requests; price and availability confirmed by a person on WhatsApp | Accepted | Always confirm total before delivery |
| T13 | "Who changed this price?" cannot be answered | R | Low | Only the last-updated time is kept | To do | Add an audit table later |
| T14 | Customer data leaks | I | High | Orders readable by admin only; minimal data collected; notice on the form | Partly | Admin two-step sign-in; delete old orders on a schedule; Kenya Data Protection Act check (T27) |
| T15 | Secrets committed to GitHub | I | High | .gitignore; only the public key is in config.js; a test scans the repo | Partly | Never put a secret or service_role key anywhere in code; use a private repo |
| T16 | Docs, SQL or tests served publicly | I | Med | Only `public/` is published | Done | Confirm on the live URL that /README.md is a 404 |
| T17 | The public key is "stolen" | I | Low | It is public by design; the database rules are the protection | Done | Rules tested with that key (S1 to S4) |
| T18 | Customer text pasted into an AI tool leaks personal data | I | Med | Comment export removes names and phones; AI policy | Done | Follow 05 |
| T19 | Fake orders flood the database | D | Med | Size and format checks on new orders | Partly | Add a CAPTCHA or an edge function rate limit if it happens; admin can bulk-delete |
| T20 | Free Supabase project pauses or hits limits | D | High | None | To do | Weekly visit or checks; weekly CSV export; upgrade when income starts |
| T21 | Hosting account paused for breaking the free plan's terms | D | High | None | Accepted | The free host chosen is non-commercial only (see 07). Moving a static site takes minutes: keep that option ready |
| T22 | Storage filled with photos | D | Low | 3 MB limit; farmers upload few photos | Partly | Review storage use monthly |
| T23 | A farmer account becomes admin | E | High | Users cannot edit profiles; roles are set only in the dashboard | Done | Run security test S4 |
| T24 | Strangers create accounts | E | High | Sign-ups must be switched off | To do | Supabase: Authentication, turn off sign-ups. Verify by trying to sign up |
| T25 | A third-party script is compromised | T | Med | No third-party scripts; fonts only; CSP | Done | Do not add scripts without review |
| T26 | Developer laptop compromised | All | High | None formal | To do | Updates, disk encryption, do not run unknown scripts |
| T27 | Breaking data protection law (Kenya) | Legal | High | Notice on order form; collect little | To do | Check whether you must register with the Office of the Data Protection Commissioner and what a privacy notice must say; set a retention period |
| T28 | Only one person can run everything | D | Med | This documentation | Partly | Second admin account later; write down recovery steps |
| T29 | Backups never tested | D | High | CSV export of orders | To do | Weekly export; test a restore once |
| T30 | AI-written code adds a bug or vulnerability | T/E | Med | Tests; review checklist in 05 | Partly | Small changes; read every diff; run the tests |
| T31 | Prompt injection in future AI analysis of comments ("ignore your rules...") | T | Med | AI is not connected to any system; output is advice only | Future | Treat comments as data; human reads results |
| T32 | AI invents a fact or trend and we advise a farmer wrongly | T | Med | Show the numbers; verify before acting | Partly | See 05 |

## Do these before launch (highest value first)

1. Strong, private passwords and each farmer changes theirs (T01).
2. Two-step sign-in on GitHub, Vercel and Supabase (T04).
3. Turn off sign-ups in Supabase and run `setup.sql` (T24, T11, T19).
4. Run the security tests below with the public key (T07).
5. Private repo; confirm `/README.md` and `/docs/` are not reachable on the live site (T15, T16).
6. Weekly export of orders; know how to resume a paused project (T20, T29).

## Security tests to run on the live setup

Replace `URL` and `ANON` with your Supabase project URL and publishable (public) key. Each command should be **refused or return nothing**.

```bash
# S1: visitor reads orders -> expect [] (empty) or an error
curl -s "URL/rest/v1/orders?select=*" -H "apikey: ANON"

# S2: visitor changes an item -> expect an error, item unchanged
curl -s -X PATCH "URL/rest/v1/items?id=eq.spinach" -H "apikey: ANON" \
  -H "Content-Type: application/json" -d '{"price":1}'

# S2b: visitor adds a completed order -> expect an error (only status new is allowed)
curl -s -X POST "URL/rest/v1/orders" -H "apikey: ANON" \
  -H "Content-Type: application/json" -d '{"name":"x","phone":"0712345678","mode":"collect","items":[{"id":"x"}],"status":"completed"}'

# S3: farmer AK changes an EM item -> sign in as AK, then try the same PATCH on an EM item with AK's token -> expect no change
# S4: farmer changes own role -> PATCH /rest/v1/profiles with AK's token -> expect an error
# S5: visitor signs up -> POST URL/auth/v1/signup -> expect "signups not allowed"
```

Also open `https://YOUR-SITE/README.md`, `/docs/04-threat-model.md` and `/supabase/setup.sql`: all must be 404.

## Residual risks we accept for now

Order text is only trusted after a person confirms it (T12). Fake orders are possible but harmless to data (T19). A host or database pause can interrupt service (T20, T21). Review this table after every new feature, and at least every three months.

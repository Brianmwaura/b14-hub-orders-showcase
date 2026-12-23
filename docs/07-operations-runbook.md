# 07. Operations runbook

## Hosting and plan facts (checked December 2026)

| Topic | Fact | Source |
|---|---|---|
| Vercel free (Hobby) | Limited to non-commercial personal use; commercial use needs Pro | https://vercel.com/docs/limits/fair-use-guidelines |
| Supabase free | Projects with low activity over 7 days are paused; paid projects are not | https://supabase.com/docs/guides/platform/pausing-projects |
| Netlify free | Commercial projects are allowed on the free plan | https://www.netlify.com/blog/introducing-netlify-free-plan |

**Decision (owner):** use Vercel's free plan for the live site and the portfolio demo because there is no money to spend yet.

**Risk we accept, and the trigger:** earning commission from orders is commercial use, which Vercel's free plan does not allow, so the account could be paused. Because the site is only static files, moving to another host takes minutes. **Move to Pro or to a free host that allows commercial use as soon as the first real orders and commission begin**, or earlier if Vercel contacts you.

## Routine

| When | Task |
|---|---|
| Daily during order hours | Read WhatsApp orders; confirm; mark completed in admin, Orders |
| Weekly | Admin, Orders, Download for Excel; keep the file. Open the Supabase dashboard (keeps the project active). Check Insights and Comments. Message farmers feedback |
| Monthly | Review storage use, Auth users, who has access to GitHub, Vercel, Supabase. Review the threat table |
| Quarterly | Practise a restore from the exports. Review AI policy |

## Automatic refresh and usage

Each open customer page asks the database for the item list once a minute, and only while its tab is visible. A few dozen visitors is tiny. If traffic grows a lot, lengthen the interval (the number `60000` in `public/index.html`) or switch to Supabase Realtime, and watch the usage page in the dashboard.

## Backups

- Orders: the CSV download.
- Items and profiles: Supabase, Table Editor, export CSV for each table.
- Code: GitHub.
- Free Supabase plans may not include backups you can rely on: **verify what your plan includes** and keep your own exports.

## Incidents

| Situation | Do this, in order |
|---|---|
| **Site shows no products or sign-in fails** | Open the Supabase dashboard. If the project is paused, click Resume. Check Vercel status. Check the browser console |
| **Suspected account takeover** (strange changes, unknown orders) | Change the passwords of the affected accounts in Supabase; sign out everywhere; check the `profiles` table has only your three roles; review recent items and orders; change GitHub and Vercel passwords; tell the farmers |
| **Flood of fake orders** | In Supabase run a delete on the fake rows; add a CAPTCHA or rate limit (future work); tell customers to confirm by WhatsApp |
| **Wrong or deleted data** | Restore from the latest CSV export; ask the farmer to re-check their products |
| **Leaked key** | The public (publishable or anon) key leaking needs no action. If a secret or `service_role` key, or a password, leaks: rotate it in the Supabase dashboard immediately, then search GitHub history for it and remove it |
| **Photo or description misuse** | Admin edits or removes the item; remove the photo; check whose account was used |
| **Customer asks for their data to be deleted** | Find the orders by phone in Supabase; delete or blank them; note the date |
| **Vercel pauses the project** | Move the `public/` folder to another host (Netlify drag and drop); keep the same Supabase |

## Joiners and leavers

- New farmer: create the Auth user (Auto Confirm), add a profile row with role `farmer` and a seller code, hand over the login in person, they change the password at once.
- A farmer leaves: delete the Auth user, set their items to Finished or remove them.

## Keys and settings to know

| Item | Where | Notes |
|---|---|---|
| Project URL and publishable key (or older anon key) | Supabase, Project Settings, API Keys | Goes in `public/config.js` |
| Secret key (`sb_secret_...`) or `service_role` key | Same page | **Never** in the code or a prompt |
| Sign-ups | Supabase, Authentication | Must stay off |
| Photo limits | Storage, bucket `product-images` | Set by `setup.sql`: 3 MB, JPEG/PNG/WebP |

# 08. Run it locally, put it on GitHub, make it live

Written for Linux (including Kali), with notes for Windows. Take it one part at a time.

## Part A: run it on your computer (10 minutes)

1. **Install the tools.**
   - Linux (including Kali): `sudo apt update && sudo apt install -y git python3 nodejs npm`
   - Check: `git --version`, `python3 --version`, `node -v`. Node should say 18 or higher. If older, install a newer one from https://nodejs.org.
   - Windows: install Git for Windows (it includes Git Bash), Python 3 and Node. Use `python` instead of `python3`.
2. **Unzip** `b14-hub-orders.zip`. It creates a folder called `b14-hub-orders`.
3. **Open a terminal inside that folder.** Check you are in the right place:
   ```bash
   cd "path/to/b14-hub-orders"     # use quotes if any folder name has a space
   pwd                             # shows where you are
   ls                              # must show: public  docs  supabase  tests  README.md  vercel.json
   ls public                       # must show: admin.html config.js farmer.html guide.html index.html
   ```
   If `ls` shows a folder called `b14-hub-orders` instead, you are one level too high: `cd b14-hub-orders`. If `public` is empty or missing, unzip again.
4. **Start a small web server** (it keeps running; that is normal):
   ```bash
   python3 -m http.server 8080 --bind 127.0.0.1 --directory public
   ```
   `--bind 127.0.0.1` means only your own computer can open it.
5. **Open in your browser:** `http://localhost:8080/` (customer), `/farmer.html`, `/admin.html`.
6. **Stop the server** with Ctrl+C.
7. **Run the tests** in the same folder: `node tests/app.test.js`. You should see "passed" and "0 failed".

With no settings, the pages run in demo mode: nothing leaves your browser. Safe to experiment.

## Part B: create the real database (Supabase, 15 minutes)

1. Go to https://supabase.com, sign up (turn on two-step sign-in), **New project**. Save the database password in a password manager.
2. **SQL Editor, New query:** paste all of `supabase/setup.sql`, run. If there is an error, read it, fix that line, run again (the file can be re-run).
3. **Authentication:** turn **off** new user sign-ups.
4. **Authentication, Users, Add user, Create new user.** Tick **Auto Confirm User**. Create:
   - `admin@b14hub.app`
   - `farmer.a@b14hub.app`
   - `farmer.b@b14hub.app`

   Give each a strong password of your own (12 or more characters). Never put these passwords in code, notes in the repo, or WhatsApp groups.
5. Back in the SQL Editor run **STEP 2** at the bottom of `setup.sql` (it gives each user a role).
6. **Project Settings, API Keys:** copy the **Project URL** and the **publishable key** (it starts with `sb_publishable_`). If your project only shows the older keys, use the **anon** key (a long text starting `eyJ`). **Never** copy the secret key (`sb_secret_...`) or the `service_role` key.
7. Open `public/config.js` and fill in `phone` (your WhatsApp number), `supaUrl`, `supaKey`. The key must be the publishable (or anon) one.
8. Test locally again (Part A, step 3). Sign in on `/farmer.html` as `farmer.a`, change a product, then reload `/` to see it.

## Part C: put it on GitHub (private)

1. Make a GitHub account; turn on two-step sign-in.
2. On github.com, **New repository**: name `b14-hub-orders`, **Private**, do not add a README (we have one).
3. In your project folder:
   ```bash
   git init -b main
   git config user.name "Your Name"
   git config user.email "your-email@example.com"
   git add .
   git status                      # read the list: no passwords, no keys
   node tests/app.test.js          # must pass
   git commit -m "Initial commit: B14 Hub orders"
   git remote add origin https://github.com/YOUR-USERNAME/b14-hub-orders.git
   git push -u origin main
   ```
   GitHub asks you to sign in. With HTTPS, create a **personal access token** (Settings, Developer settings) and use it as the password; or set up an SSH key and use the `git@github.com:...` address.
4. Check the repo page in your browser. Confirm `public/config.js` shows only the URL and the public key.

## Part D: make it live on Vercel

1. Go to https://vercel.com, **Sign up with GitHub** (turn on two-step sign-in).
2. **Add New, Project**, choose `b14-hub-orders`, **Import**.
3. **Framework Preset: Other.** Leave Build Command and Install Command empty. **Output Directory should show `public`** (from `vercel.json`). Click **Deploy**.
4. Open the address Vercel gives you. Try `/`, `/farmer.html`, `/admin.html`.
5. Check that `/README.md`, `/docs/04-threat-model.md` and `/supabase/setup.sql` give "404". If any opens, stop and fix the Output Directory.
6. In Supabase, **Authentication, URL Configuration:** set Site URL to your Vercel address.
7. Run the manual checks M1 to M10 in [06](06-testing-and-release.md) and the security tests in [04](04-threat-model.md).

**Every later change:** edit, run the tests, `git add . && git commit -m "what changed" && git push`. Vercel republishes by itself.

**Hosting terms:** Vercel's free plan is for non-commercial use. Read the decision and the trigger to move in [07](07-operations-runbook.md).

## Part E: portfolio demo (safe for visitors)

The demo uses the same code with a blank `config.js`, so visitors play with sample data stored only in their own browser and can never touch real data.

```bash
git checkout -b demo
# edit public/config.js so phone, supaUrl and supaKey are all ""
git add . && git commit -m "Demo: blank config" && git push -u origin demo
```

In Vercel, **Add New, Project**, import the same repo again, name it `b14-hub-demo`, and under Settings, Git, set **Production Branch** to `demo`. Link its address from your portfolio with a line such as "Demo (sample data, nothing is saved on a server)". Keep fixes in `main` and merge them into `demo`.

## Part F: when something does not work

| Problem | Try |
|---|---|
| Browser says 404 "File not found" | You are not inside the project folder, or `public` has no `index.html`. Run `pwd` and `ls public`, then `cd` into the folder that contains `public` (Part A, step 3) |
| Blank page | Open the browser console (F12). Read the first red message |
| "Ordering is not set up yet" | `phone` in `public/config.js` is empty |
| Sign-in fails | Username must match the email you created (`farmer.a` becomes `farmer.a@b14hub.app`); user must be Auto Confirmed; STEP 2 must have run |
| Products do not load | Wrong URL or key in config.js, or the project is paused |
| Photo will not upload | The page now shows the reason under the photo buttons. Check the bucket `product-images` exists (Storage), that `setup.sql` ran, and that you are signed in as that farmer. HEIC photos cannot be read by some browsers: use the camera button or a JPG or PNG |
| Page looks unstyled after adding headers | The security header (CSP) may be blocking something: check the console and adjust `vercel.json` |

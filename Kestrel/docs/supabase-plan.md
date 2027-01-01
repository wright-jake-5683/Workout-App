# Supabase backend plan

## Progress

Updated 2026-12-31.

| Step | Status |
|---|---|
| 1. Supabase project | **Done.** `kestrel-dev` is online and answers with its publishable key. |
| 2. Web address | **Done.** The app is live at `https://kestreltraining.app` and works offline from the Home Screen. |
| 3. Sign-in emails | **Done.** Resend sends codes from `mail.kestreltraining.app`. A test code arrived and signed in, a used code was refused, and the `_dmarc` record is live. Signing back in to an existing account works too. |
| 4. Docker and local copy | **Next.** Docker isn't installed yet. |
| 5 onward | Not started. Journals don't sync yet. |
| Friends and Battle | **Connected to `kestrel-dev`.** Joining, signing out and signing back in work on this computer. It's live at `https://kestreltraining.app`. Next: part F of [Connect Friends and Battle](#connect-friends-and-battle). |

**Remember:** sign-up is invite only, through the hook from part C. Keep that hook on. The test user from step 3 can be deleted.

## Connect Friends and Battle

Friends (profiles, droids and messages) and Battle are built on the `worktree-friends_feature` branch. Most of their testing was on a stand-in database. On `kestrel-dev`, only joining and signing in have been tried so far, and nothing has been tried on an iPhone.

The project, web address and sign-in emails from steps 1 to 3 are already done, and Docker isn't needed. Do the parts in order.

**Good to know first**

- Every push to `main` updates the live app, so push only where it says to.
- This brings accounts in early, for Friends and Battle only. The rest of Kestrel still works without one, and journals still don't sync.
- Invites are codes typed into the app, not links, so there's no join page. Each works once, for 7 days. Whoever sent it becomes the new person's first friend.
- It covers the friends side of steps 7, 8 and 10 to 14. Journal tables and sync (steps 15 to 17) are still to do.

### Part A. Claude: merge the code

1. Merge `main` into `worktree-friends_feature` and resolve the conflicts. Both sides changed the README, this plan, `package.json` and the built files in `Kestrel/Web`. Keep this copy of the plan, and keep both sets of tests in `package.json`.
2. In `Kestrel/Web/_headers`, add `connect-src 'self' https://YOUR-PROJECT.supabase.co;` to the `Content-Security-Policy` line, using the real Project URL. Without it, the live site blocks every request to Supabase. `serve.py` already allows it on this computer.
3. Run `npm install`, because the branch adds two packages, then `npm run build` and `npm test`.
4. Merge the branch into `main`. It's safe to push at this point, because Friends and Battle are still hidden.

- [ ] **Done when:** the tests pass and the live app works as before.

### Part B. You: create the database tables

1. In the Supabase dashboard, open `kestrel-dev` → **SQL Editor** and start a new query.
2. Paste in all of `supabase/migrations/20261231000000_friends.sql` and run it.
3. Do the same with `supabase/migrations/20270101000000_battles.sql`. The order matters, because Battle builds on Friends.

Run each file once. If one shows an error, stop and send Claude the message. Running it again will say things "already exist".

The tables are in a schema called `kestrel`, not `public`, so choose it in the **Table Editor** to see them. Supabase's Security Advisor may warn that signed-in users can call `SECURITY DEFINER` functions. That's how this is designed: the app can't touch the tables, only these functions, and each one checks who is asking.

- [x] **Done when:** the `kestrel` schema lists `profiles`, `invites`, `friendships`, `blocks`, `messages`, `settings`, `battles` and `fighters`.

### Part C. You: make sign-up invite only

1. Open **Authentication → Hooks** and add a **Before User Created** hook.
2. Choose **Postgres** as the type, schema `public` and function `require_invite`, then turn it on.
3. Leave **Allow new users to sign up** on. This replaces turning it off in step 10: the hook refuses anyone without a working invite, but with sign-ups off, invited people couldn't join either.

- [x] **Done when:** Claude asks for a code for a new email address without an invite, and Supabase refuses.

### Part D. You: make your own invite

Nobody can invite you, so make the first code in the **SQL Editor**:

```sql
select kestrel.make_invite(null);
```

Copy the code it shows. Only a scrambled version is stored, so it can't be shown again, but you can always make another. You need it even if you use the email of the existing test user.

- [x] **Done when:** you have a code like `ABCDE-FGHJK`.

### Part E. Claude: switch it on

1. Get the **Project URL** and **publishable key** from **Connect** in the dashboard. Never use the secret key or database password.
2. Put both in `src/backend.js`, then run `npm run build`.
3. **You:** run `npm start`, open `http://127.0.0.1:8765/app.html`, choose **Friends → I have an invite**, and join with the code from part D. This uses the real project, so the email is real too.
4. When that works, commit and push to `main`. The live app now shows Friends and Battle.

- [ ] **Done when:** you've joined on this computer, and Friends shows at `https://kestreltraining.app`.

### Part F. You: test with two accounts

Use a second email address of your own. Create its invite in the app under **Friends → Add friend**.

- [ ] Both people see each other's droid and profile.
- [ ] Messages arrive both ways.
- [x] Sign out and back in, with the button beside Settings. This email uses the other template, so it finishes the last check from step 3.
- [ ] One person challenges the other to a 3-day battle. It starts the next day, and completed sets change the score.
- [ ] Winning, losing and drawing all show the right result, and a prize can be collected once. See below for how to skip the wait.
- [ ] On an iPhone, in Safari and in the Home Screen app, the message box stays above the keyboard. They have separate sign-ins, so sign in to each.
- [ ] The Xcode app builds, and you're still signed in after closing it. Its Keychain code has never been compiled.

**To test results without waiting,** run all of `supabase/testing/battle-tools.sql` once in the **SQL Editor**. Then run one of these at a time, with your username:

```sql
select kestrel.test_battle('your_username', 'start');   -- an accepted battle starts today
select kestrel.test_battle('your_username', 'end');     -- it ends now, with its real scores
select kestrel.test_battle('your_username', 'won');     -- it ends now and you win. Also 'lost', 'draw' or 'none'
select kestrel.test_battle('your_username', 'remove');  -- deletes your newest battle, for both people
```

With no battle going, `won`, `lost`, `draw` and `none` make a pretend one, so they work with a single account. Prizes you collect are real bolts in that device's journal, and removing the battle doesn't take them back. The app can't call this tool. When you've finished testing, take it out with `drop function kestrel.test_battle(text, text);`.

**Before inviting anyone else,** finish backups (step 18), and write the privacy policy (step 20). Messages aren't end-to-end encrypted, so anyone with access to the Supabase project can read them.

### If something goes wrong

| Problem | What to check |
|---|---|
| No Friends button or Battle tab | `src/backend.js` is empty, or `npm run build` wasn't run after filling it in. On a phone, close the app fully and open it again to get the new version. |
| "You're offline" on the live site, but fine on this computer | `_headers` doesn't allow the Project URL (part A) |
| "That invite doesn't work" | It was used, cancelled or is over 7 days old. Make another. |
| "Something went wrong" when asking for a code | Look at the Auth logs. The hook may point to the wrong function (part C). |
| Battle says it isn't available | The second SQL file hasn't been run (part B) |
| "Friends is unavailable right now" | The project may be paused. Resume it from the dashboard. |
| No email, or a link instead of a code | See the table in step 3 |

### Switches

Run these in the **SQL Editor** when you need them:

```sql
-- Stop all invites, including unused ones people have sent. Set it to true to allow them again.
update kestrel.settings set inviting = false;

-- Limit how many invites each person gets
update kestrel.settings set invite_limit = 5;

-- Stop one person from inviting
update kestrel.profiles set can_invite = false where handle = 'their_username';

-- Lock an account out right away. Set it to null to let them back in.
update kestrel.profiles set disabled_at = now() where handle = 'their_username';
```

**When the local copy is set up (step 4):** the two SQL files will already be in `supabase/migrations`. Since they were run by hand, Claude has to mark them as already applied on `kestrel-dev` before pushing any database change, or Supabase will try to run them again.

## Overview

Kestrel keeps working offline. The journal is saved on the device first, and Supabase holds each user's synced copy.

## Decisions

- **Hosting:** Supabase Free tier, with one project, `kestrel-dev`. A local copy in Docker is used for risky changes and tests.
- **Web address:** `https://kestreltraining.app`, served by Cloudflare Workers.
- **Accounts:** required for everyone. Sign-in uses emailed 6-digit codes, because redirect links are awkward in the iPhone app, which loads from local files.
- **Sign-up:** invite only. Any current user can invite people with a link.
- **Invites:** no limit per user for now. The limit is a setting, so one can be added without an app update. Each link works once, expires after 7 days and can be cancelled. Inviting can be switched off for one person or for everyone.
- **Launch order:** the Home Screen web app first, the App Store later.

## Design

### Database

| Table | Holds |
|---|---|
| `profiles` | Name, account status, latest sync number |
| `journal_docs` | One row per user per piece (`plan`, `goals`, `game`, `day:2026-12-30`), as JSON with a version number |
| `user_roles` | Who is an admin; users can't edit it |
| `admin_audit` | Every admin action |
| `invites` | Who invited whom, expiry and status, with only a hash of each invite code |

Settings for the invite limit and the off switches are stored here too. JSON keeps `src/schema.js` as the main definition of the data; the tradeoff is that reports across users are harder to write.

### Security

- Row-level security limits users to their own rows.
- Disabling an account doesn't cancel a login token already issued, so the database checks account status on every request.
- The app contains only the **publishable** key. The secret key stays in server functions and out of Git. Skip the older `anon` and `service_role` keys, which are being retired.
- The iPhone app keeps the login in the Keychain.
- Admins don't see journal contents by default, because they include weight, food and notes.

### Sync

1. Save locally and mark the piece as unsynced.
2. When online, send it with the version it was based on. The server rejects outdated versions.
3. Fetch anything newer. If both sides changed the same piece, use the existing "which copy to keep?" screen.

Take care that:

- a new phone's blank journal never overwrites the cloud copy
- two accounts on one device stay separate
- bolts and crates opened on two devices get their own merge rule
- after the first sign-in, the app still opens and saves offline, even if the login has expired

### Invites

1. A user taps **Invite someone** in Settings and shares the link.
2. The link opens a join page on the web address. The person enters their email, then the 6-digit code.
3. Their account is created and the link stops working. They then sign in with that email in the Home Screen or iPhone app.

The join page is on the web because a link can't open the Home Screen app, and Safari and that app don't share sign-ins.

## Steps

**You** marks steps that need the owner's accounts or devices.

### 1. Set up

Do all four steps before the sign-in test. Step 3 has to come first because the test needs emailed codes. Steps 2 and 3 both use the `kestreltraining.app` domain.

#### Step 1. You: create the `kestrel-dev` project

This is the online database and sign-in service that the app will talk to.

1. Sign in at [supabase.com](https://supabase.com/dashboard) and create an organization on the **Free** plan. An organization is a folder for projects that share one bill.
2. Click **New project** and name it `kestrel-dev`.
3. Set a strong database password and save it in a password manager. Supabase won't show it again, though you can reset it.
4. Choose the region closest to most of your users, then create the project.
5. Click **Connect** at the top of the project page and copy the **Project URL** and the **publishable key**.

| Item | Share it? | Why |
|---|---|---|
| Project URL | Yes | It's only the project's address |
| Publishable key (starts `sb_publishable_`) | Yes | It's made to be visible inside the app; the access rules protect the data |
| Secret key (starts `sb_secret_`) | **Never** | It skips the access rules and can read or change everyone's data |
| Database password | **Never** | It gives direct access to the whole database |

"Never" includes chats, screenshots and Git.

- [x] **Done when:** you've sent the Project URL and publishable key.

#### Step 2. You: put the app at its permanent web address

The address is `https://kestreltraining.app`. It's registered with Cloudflare, which also manages its DNS. People open Kestrel there, and invite links use it too.

- **Why it must stay the same:** phones store a web app's data under its exact address. If the address changes, the app opens at the new one with an empty journal. Unsynced entries stay behind at the old one, old invite links may break, and everyone has to add the app to their Home Screen again. Keep auto-renew on.
- **Why HTTPS:** it's the secure, padlocked kind of address. iPhones require it for the app to work offline. Cloudflare sets it up.

The app is hosted on **Cloudflare Workers**, which Cloudflare recommends over Pages for new projects. Serving the app's files is free. `wrangler.jsonc` tells Cloudflare which folder to serve. In `Kestrel/Web`, `_redirects` makes the plain address open the app and `_headers` holds the security settings.

These files must be on GitHub first. Some button names may differ slightly on screen.

1. In the [Cloudflare dashboard](https://dash.cloudflare.com), open **Workers & Pages → Create application** and choose to import a Git repository.
2. Give Cloudflare access to only the `Workout-App` repository, then select it.
3. Enter these settings, then deploy:

   | Setting | Value |
   |---|---|
   | Project name | `kestrel` (must match `wrangler.jsonc`) |
   | Production branch | `main` |
   | Build command | leave blank |
   | Deploy command | `npx wrangler deploy` |
   | Root directory | `Kestrel` |

4. In the project's settings, find **Domains & Routes** and add `kestreltraining.app` as a custom domain.
5. On an iPhone, open `https://kestreltraining.app` in Safari, add it to the Home Screen, and check that Settings says **Offline ready**.

After that, every push to `main` updates the live app, so keep unfinished work on a branch. Run `npm run build` before committing app changes, because Cloudflare serves the built files as they are in Git.

Use only `kestreltraining.app` for a real journal. The `workers.dev` test address keeps a separate one. To move an existing journal, export it from the old app and import it in the new one.

- [x] **Done when:** the app opens at `https://kestreltraining.app` and works offline from the Home Screen.

#### Step 3. You: connect Resend to send sign-in codes

Kestrel signs people in by emailing them a 6-digit code. [Resend](https://resend.com) is the service that will send those emails, from an address on your own domain.

**Do this before the sign-in test.** Supabase's built-in sender can't be used, for two reasons:

- On Free projects created since June 3, 2026, you can't edit the email text while using the built-in sender. Supabase's emails contain a link unless you edit them to show a code.
- It sends only about 2 emails an hour, and only to members of your Supabase organization.

**Part A: add your domain to Resend**

1. Create a Resend account and turn on two-step login. The free plan allows 100 emails a day and 3,000 a month.
2. Open **Domains → Add domain** and enter `mail.kestreltraining.app`. Resend recommends sending from a subdomain like this. It keeps the reputation of these emails separate from the main domain. The web app stays at `kestreltraining.app`.
3. Choose the region closest to your users.
4. Leave open tracking, click tracking and receiving email off. Sign-in codes don't need them.

**Part B: prove you own the domain**

DNS records are public settings attached to a domain. These ones tell Gmail, iCloud and others that Resend may send email for you.

1. On the domain's page in Resend, click **Sign in to Cloudflare**. Check that it's asking to change `kestreltraining.app`, then approve it. Resend adds the records for you.
2. If that button isn't there, add the records by hand. In Cloudflare, open `kestreltraining.app` → **DNS → Records → Add record**, and copy each one exactly as Resend shows it. They usually look like this:

   | Type | Name in Cloudflare | What it does |
   |---|---|---|
   | MX | `send.mail` | Receives notices about emails that couldn't be delivered |
   | TXT | `send.mail` | SPF: lists who may send email for this address |
   | TXT | `resend._domainkey.mail` | DKIM: lets inboxes check that an email is genuine and unaltered |

   Cloudflare adds `.kestreltraining.app` to each name itself. If Resend gives you a CNAME record, set its proxy to **DNS only** (grey cloud). Don't change or delete the record that runs the web app.
3. Check whether there's already a record named `_dmarc`. If not, add a TXT record with that name and the value `v=DMARC1; p=none;`. Inbox providers look for this, and `p=none` means it won't block anything.
4. Back in Resend, wait for the domain to show **Verified**. This usually takes about 15 minutes, but can take up to 72 hours.

**Part C: create a key for Supabase**

1. In Resend, open **API Keys → Create API key** and name it `supabase-kestrel-dev`.
2. Set the permission to **Sending access**, and limit it to `mail.kestreltraining.app`. If the key ever leaks, it can only send email from that address, not change your account.
3. Copy the key, which starts with `re_`, into your password manager. **Never put it in chat, screenshots or Git.** If it leaks, delete it in Resend and make a new one.

**Part D: connect Supabase**

1. In the Supabase dashboard, open `kestrel-dev` → **Authentication**, and find the email or SMTP settings. Turn on **custom SMTP**, the standard way for one system to send email through another.
2. Enter these values and save:

   | Setting | Value |
   |---|---|
   | Sender email | `login@mail.kestreltraining.app` |
   | Sender name | `Kestrel` |
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | The `re_` key from Part C |

   The username is the word `resend`, not your email address. The sender address doesn't need an inbox, but replies to it won't reach you.
3. Open **Authentication → Rate Limits**. Supabase starts at 30 emails an hour, which is enough for testing. Raise it before inviting a group.

Resend also offers a one-click Supabase connection. The steps above take a little longer, but let you limit what the key can do.

**Part E: send a code instead of a link**

1. In Supabase, open **Authentication → Email Templates** (it may be listed under **Emails**).
2. Edit both **Confirm sign up** (for new people) and **Magic link or OTP** (for people who already have an account). Replace the text that contains the link with:

   ```html
   <h2>Your Kestrel code</h2>
   <p>Enter this code to sign in:</p>
   <p style="font-size:28px;letter-spacing:4px"><strong>{{ .Token }}</strong></p>
   <p>If you didn't ask for this, you can ignore this email.</p>
   ```

   Supabase swaps `{{ .Token }}` for the real code, so type it exactly as shown.
3. Set both subjects to `Your Kestrel code`.
4. Open **Authentication → Sign In / Providers**, click **Email** in the list of providers, and set **Email OTP Length** to `6`. OTP means "one-time password", which is the code. Save if you changed it.

**Part F: test it**

Tell Claude which address to use, ideally one that isn't in your Supabase organization. Claude can request a code with the publishable key. This creates a test user, which you can delete afterwards.

| Problem | What to check |
|---|---|
| No email arrives | Look in spam, then **Emails** in Resend. If it isn't listed there, Supabase didn't send it, so check its Auth logs. |
| Error about the login or key | The username must be `resend`, and the password must be the whole key |
| Error about the sender or domain | The domain must be **Verified**, and the sender must end in `@mail.kestreltraining.app` |
| The email has a link, not a code | One of the two templates still has the original text |
| "Rate limit exceeded" | Wait, or raise the limit in Supabase |

**Why the limits matter:** every sign-up and every new sign-in uses at least one email. At 100 a day, no more than 100 people can join or sign in that day. Upgrade Resend before a big round of invites.

- [x] **Done when:** a 6-digit code arrives from `login@mail.kestreltraining.app` at an address that isn't in your Supabase organization.

#### Step 4. Install Docker and set up the local copy

Docker runs programs in sealed-off containers. Here it runs a private copy of Supabase on your computer, so risky changes and tests never touch real people's data.

1. **You:** follow [Installing Docker](#installing-docker) below, including the restart.
2. Claude then runs `npx supabase init`, which creates the `supabase/` folder. It holds the database design, access rules and server functions as files, so Git records every change. Passwords and secret keys never go in it.
3. Claude runs `npx supabase start`, which downloads and starts the local copy. The first run downloads several GB. Supabase recommends giving Docker at least 7 GB of memory.

The local copy has its own dashboard at `http://127.0.0.1:54323`. It catches all its emails in a test inbox at `http://127.0.0.1:54324`, so you can test codes without an email service.

- [ ] **Done when:** the local dashboard opens in your browser.

### 2. Prove sign-in works

- [ ] 5. Build a small throwaway test of email-code sign-in and one saved record.
- [ ] 6. **You:** try it in Safari, the Home Screen app and the Xcode app. **Stop here if any of them fails.** The Xcode app is the biggest unknown.

### 3. Build the database

- [ ] 7. Create the tables, the invite limit setting and the off switches.
- [ ] 8. Add the access rules and version-checked saving.
- [ ] 9. Test on the local copy that users can't reach each other's data.

### 4. Accounts and invites

- [ ] 10. Turn off open sign-up in Supabase. **You:** create the first account in the dashboard, since it has no inviter.
- [ ] 11. Add the sign-in screen, offline access after sign-in, sign-out, and in-app account deletion with an offer to export first.
- [ ] 12. Add a server function that creates and checks invites. It uses up a link only after the email code is confirmed.
- [ ] 13. Build the join page and **Invite someone**, with a list of open invites.
- [ ] 14. Test used, expired and cancelled links, and two people using one link at once. Run these on the local copy first.

### 5. Sync

- [ ] 15. Upload existing journals and download them on new devices. Ask if both sides have data.
- [ ] 16. Add the offline queue, conflict screen, bolts and crates rule, and a "Sync unavailable" message for when the project is paused.
- [ ] 17. **You:** test two devices with offline edits on both.

### 6. Protect the data

- [ ] 18. Schedule daily encrypted backups to somewhere private, practice a restore on the local copy, and add an outage alert. **Finish this before inviting anyone.**

### 7. Manage users

- [ ] 19. Start with the Supabase dashboard. Later, build an admin page with two-step login: search, last sync, disable, restore, export, delete, invite history and an action log.

### 8. Launch

- [ ] 20. Write the privacy policy, and update the "stays on this device" wording and Apple privacy details. Apple Health readings stay on the phone.
- [ ] 21. **You:** invite a few testers, then let them invite others.
- [ ] 22. **You:** move off the old hosted version using export and import, then retire it.
- [ ] 23. When it's ready for production: upgrade, make `kestrel-dev` the live project, and create a new, empty dev project. Accounts and journals don't have to move.

## Free tier limits

Check these on Supabase's own pages before relying on them; some came from third-party guides.

- A project pauses after about a week of low activity and **doesn't wake itself**. Resume it from the dashboard. Until then nobody can join, sign in or sync, but people already signed in can keep logging.
- A daily request may help prevent pausing, but it isn't guaranteed.
- There are no included backups, hence step 18.
- The database limit is 500 MB.
- Pro is about $25 a month. Consider it when strangers rely on the app, the database nears its limit, or a pause affects real users.
- Billing appears to be per organization. Put unrelated projects in a separate organization, so upgrading Kestrel doesn't affect them.

Once testers join, `kestrel-dev` holds real people's data. Treat it as live, and run tests and practice restores only on the local copy.

## App Store

- Apps with accounts must offer account deletion inside the app.
- Apple expects apps without significant account features to work without a login. Sync may justify requiring one, but a reviewer could disagree. They would also need a demo account.
- Publishing needs Apple's paid developer membership.

## Installing Docker

For Ubuntu 26.04 on amd64. Run these in a normal terminal, in order. `sudo` runs a command as administrator, so it will ask for your password.

### Add Docker's download source

```bash
sudo apt update
```
Refreshes Ubuntu's list of available packages. It doesn't install or upgrade anything.

```bash
sudo apt install -y ca-certificates curl
```
Installs two small tools: `ca-certificates` lets the computer verify secure websites, and `curl` downloads files. `-y` answers "yes" to the install prompt.

```bash
sudo install -m 0755 -d /etc/apt/keyrings
```
Creates the folder where Ubuntu keeps the signing keys of download sources, if it isn't there already. Despite its name, `install` only makes a folder here. `0755` means everyone can read it but only the administrator can change it.

```bash
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
```
Downloads Docker's public signing key into that folder. Ubuntu uses it to check that packages really come from Docker.

```bash
sudo chmod a+r /etc/apt/keyrings/docker.asc
```
Makes the key readable by all users, because Ubuntu's package tool needs to read it.

```bash
sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<'SOURCES'
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: resolute
Components: stable
Architectures: amd64
Signed-By: /etc/apt/keyrings/docker.asc
SOURCES
```
This is one command, so paste the whole block. It writes the lines between the two `SOURCES` markers to a file that tells Ubuntu where to get Docker. `resolute` is the codename for Ubuntu 26.04, `stable` means finished releases only, and `Signed-By` points to the key from the earlier step.

### Install Docker

```bash
sudo apt update
```
Refreshes the package list again, this time including Docker's packages.

```bash
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
```
Installs Docker's five parts:

- `docker-ce`: the background service that manages containers
- `docker-ce-cli`: the `docker` command you type
- `containerd.io`: the lower-level program that runs the containers
- `docker-buildx-plugin`: builds container images
- `docker-compose-plugin`: starts several containers together

### Test it and finish

```bash
sudo docker run --rm hello-world
```
Downloads a tiny test container and runs it. You should see "Hello from Docker!" `--rm` removes the container afterwards.

```bash
sudo usermod -aG docker $USER
```
Adds your account to the `docker` group, so you can use Docker without `sudo`. `$USER` fills in your username. This gives any program you run the equivalent of full admin access, which is normal on a personal development machine.

Then restart the computer so the group change takes effect.

Docker can open ports past `ufw`, so run the local copy only on a trusted network, with test data only.

## Sources

- [API keys](https://supabase.com/docs/guides/getting-started/api-keys) and [key migration](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
- [Roles and access](https://supabase.com/docs/guides/api/custom-claims-and-role-based-access-control-rbac)
- [Creating a project and finding its keys](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs)
- [Custom email service](https://supabase.com/docs/guides/auth/auth-smtp) and [email limits](https://supabase.com/docs/guides/auth/rate-limits)
- [Local copy](https://supabase.com/docs/guides/local-development/cli/getting-started)
- Resend: [adding a domain](https://resend.com/docs/add-a-domain), [Cloudflare records](https://resend.com/docs/guides/dns/cloudflare), [key permissions](https://resend.com/docs/dashboard/api-keys/permissions) and [Supabase settings](https://resend.com/docs/send-with-supabase-smtp)
- [Email templates](https://supabase.com/docs/guides/auth/auth-email-templates) and [the Free plan change](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)
- [Resend pricing](https://resend.com/docs/knowledge-base/what-is-resend-pricing)
- [Cloudflare Workers recommendation](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/) and [static file pricing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- [Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Disabling](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid) and [deleting](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser) users
- [Apple account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/)

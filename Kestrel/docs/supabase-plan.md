# Supabase backend plan

Status on 2026-12-31: `kestrel-dev` exists and answers with its publishable key (step 1). Nothing is built yet. Next: put the app online (step 2) and install Docker (step 4).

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

Steps 1 and 4 are enough to start the sign-in test. Steps 2 and 3 can wait until then, but both are needed before inviting anyone. Both use the `kestreltraining.app` domain.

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

- [ ] **Done when:** the app opens at `https://kestreltraining.app` and works offline from the Home Screen.

#### Step 3. You: connect an email service

Kestrel signs people in by emailing them a 6-digit code, so something has to send those emails. Supabase's built-in sender is only for testing: it sends about 2 emails an hour, and only to members of your Supabase organization.

1. Create an account with an email service. Resend is one option; its free plan allows 100 emails a day and 3,000 a month.
2. Add `kestreltraining.app` there. The service gives you a few DNS records, which are settings you paste into the domain's DNS page in Cloudflare. They prove you own the domain and help keep the codes out of spam.
3. In Supabase, open the project's authentication email settings and turn on **custom SMTP**. SMTP is the standard way for one system to send email through another. Enter the host, port, username and password from the email service. Treat that password like the secret key.
4. Check **Authentication → Rate Limits**. Supabase starts custom SMTP at 30 emails an hour, and you can raise it.

**Why the limits matter:** every sign-up and every new sign-in uses at least one email. At 100 a day, no more than 100 people can join or sign in that day.

- [ ] **Done when:** a code arrives at an address that isn't in your Supabase organization.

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
- [Resend pricing](https://resend.com/docs/knowledge-base/what-is-resend-pricing)
- [Cloudflare Workers recommendation](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/) and [static file pricing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)
- [Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Disabling](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid) and [deleting](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser) users
- [Apple account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/)

# Supabase backend plan

Status on 2026-12-31: accounts, invites, friends, messages and battles are written and tested against a local stand-in, but have never run on a real Supabase project. Journal sync isn't started. Next: connect a project, below.

## Connect Friends

1. Create the `kestrel-dev` project.
2. Set up custom SMTP under **Authentication**. The built-in email service only reaches your own team, sends about two emails an hour, and since June 2026 doesn't let new Free projects edit the templates, which step 3 needs.
3. In **both** the **Magic link** and **Confirm sign up** email templates, replace the link with `{{ .Token }}`. The first is used for people who already have an account, the second for new ones.
4. Open the SQL editor and run the files in `supabase/migrations` in order: `20261231000000_friends.sql`, then `20270101000000_battles.sql`. If you ran the first one earlier, just run the second.
5. Under **Authentication > Hooks**, set **Before User Created** to the Postgres function `public.require_invite`. Keep sign-ups allowed: the hook is what makes them invite only. Without it, strangers could create logins, though a login without an invite can't do anything.
6. Put the project URL and the **publishable** key in `src/backend.js`, then run `npm run build`.
7. Make your own invite by running `select kestrel.make_invite(null);` in the SQL editor. Use it in Kestrel under **Friends > I have an invite**.
8. Try it in Safari, the Home Screen app and the Xcode app, with two accounts. On the phone, check that the message box stays above the keyboard.

If the app is served by something other than `serve.py`, its Content Security Policy has to allow `connect-src https://*.supabase.co`.

What changed from the plan below:

- **Accounts are optional for now.** Only Friends needs one. Kestrel works as before without it.
- **Invites are codes, not links.** The code is typed into the app, so there's no join page and no need to settle the web address first (step 2). It also avoids Safari and the Home Screen app having separate sign-ins.
- **No server functions.** Everything is done by database functions, plus the sign-up hook.
- **Tables are in a private `kestrel` schema** that the API doesn't expose. The app can only call the functions in the migration.

Switches, for the SQL editor:

```sql
update kestrel.settings set inviting = false;                                -- stop all invites, including unused ones
update kestrel.settings set invite_limit = 5;                                -- invites per person
update kestrel.profiles set can_invite = false where handle = 'someone';     -- stop one person inviting
update kestrel.profiles set disabled_at = now() where handle = 'someone';    -- lock an account out at once
```

Kestrel keeps working offline. The journal is saved on the device first, and Supabase holds each user's synced copy.

## Decisions

- **Hosting:** Supabase Free tier, with one project, `kestrel-dev`. A local copy in Docker is used for risky changes and tests.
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

- [ ] 1. **You:** create the `kestrel-dev` project. Share only its URL and publishable key, never the secret key or database password.
- [ ] 2. **You:** choose a permanent HTTPS address for the web app, also used by invite links. Changing it later strands journals saved at the old one.
- [ ] 3. **You:** connect an email service for the codes. This usually needs a domain you own. Its daily limit is the practical cap on sign-ups.
- [ ] 4. **You:** install Docker (commands below). Then add a `supabase/` folder to the repo and set up the local copy.

The sign-in test can start without steps 2 and 3, but invites can't.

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
- [x] 12. Create and check invites, using one up only after the email code is confirmed. Done in the database.
- [x] 13. Build **Invite someone**, with a list of open invites. Done with codes, so there's no join page.
- [ ] 14. Test used, expired and cancelled invites (done in `scripts/test-friends.mjs`), and two people using one at the same moment, which needs a real server.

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
- Apps where people message each other need a way to block (done) and to **report** someone, plus a published contact (not done).
- `PrivacyInfo.xcprivacy` and the App Store privacy details have to list email address, name and messages once Friends is on.
- Publishing needs Apple's paid developer membership.

## Installing Docker

For Ubuntu 26.04 on amd64. These need your password, so run them in a normal terminal.

```bash
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc

sudo tee /etc/apt/sources.list.d/docker.sources >/dev/null <<'SOURCES'
Types: deb
URIs: https://download.docker.com/linux/ubuntu
Suites: resolute
Components: stable
Architectures: amd64
Signed-By: /etc/apt/keyrings/docker.asc
SOURCES

sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo docker run --rm hello-world
sudo usermod -aG docker $USER
```

Then restart the computer. The last command lets your account use Docker without `sudo`, which gives programs you run the equivalent of full admin access.

Docker can open ports past `ufw`, so run the local copy only on a trusted network, with test data only.

## Sources

- [API keys](https://supabase.com/docs/guides/getting-started/api-keys) and [key migration](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys)
- [Roles and access](https://supabase.com/docs/guides/api/custom-claims-and-role-based-access-control-rbac)
- [Project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
- [Disabling](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid) and [deleting](https://supabase.com/docs/reference/javascript/auth-admin-deleteuser) users
- [Apple account deletion](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/)

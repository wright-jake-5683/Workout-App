// A stand-in for Supabase on this computer, for the tests and for trying Friends without an account anywhere. It runs
// the real migrations in an in-memory Postgres and copies the few sign-in and API routes the app uses. No email is sent:
// codes are printed here. Everything is gone when it stops.
//
//   npm run friends:demo
import { createHash, randomUUID } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."),
  web = path.join(root, "Kestrel", "Web");

// The parts of a Supabase database that the migrations rely on, including its habit of letting everyone call new
// functions in `public`.
const SUPABASE = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create role supabase_auth_admin nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique, raw_user_meta_data jsonb default '{}');
  create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;`;

async function createDatabase() {
  const db = await PGlite.create();
  await db.exec(SUPABASE);
  const folder = path.join(root, "supabase", "migrations");
  for (const file of (await readdir(folder)).sort()) if (file.endsWith(".sql")) await db.exec(await readFile(path.join(folder, file), "utf8"));
  const as = (role, user, run) =>
      db.transaction(async (tx) => {
        await tx.query("select set_config('request.jwt.claims', $1, true)", [user ? JSON.stringify({ sub: user, role }) : ""]);
        await tx.exec("set local role " + role);
        return run(tx);
      }),
    // The same call the app's API makes: as a signed-in person, or as nobody.
    rpc = (user, name, args = {}) => {
      if (!/^[a-z_]+$/.test(name) || !Object.keys(args).every((key) => /^[a-z_]+$/.test(key))) throw Error("Bad name");
      const keys = Object.keys(args);
      return as(user ? "authenticated" : "anon", user, async (tx) => (await tx.query(`select public.${name}(${keys.map((key, n) => `${key} => $${n + 1}`).join(", ")}) as result`, keys.map((key) => args[key]))).rows[0].result);
    },
    // What Supabase does for a new email: ask the hook, then create the login.
    signUp = async (email, invite) => {
      const event = { user: { email, user_metadata: { invite } } },
        verdict = await as("supabase_auth_admin", null, async (tx) => (await tx.query("select public.require_invite($1) as v", [event])).rows[0].v);
      if (verdict.error) throw Object.assign(Error(verdict.error.message), { status: verdict.error.http_code });
      return (await db.query("insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id", [email, { invite }])).rows[0].id;
    },
    ownerInvite = async () => (await db.query("select kestrel.make_invite(null) as code")).rows[0].code;
  return { db, as, rpc, signUp, ownerInvite };
}

const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".ttf": "font/ttf", ".webmanifest": "application/manifest+json" };

// The app, built to talk to this server instead of the project in src/backend.js. Nothing is written to disk.
async function demoBundle() {
  const esbuild = await import("esbuild"),
    { outputFiles } = await esbuild.build({
      absWorkingDir: root,
      entryPoints: ["src/app.jsx"],
      bundle: true,
      write: false,
      jsx: "automatic",
      format: "iife",
      define: { "process.env.NODE_ENV": '"production"' },
      plugins: [{ name: "demo", setup: (build) => build.onLoad({ filter: /src[\\/]backend\.js$/ }, () => ({ contents: 'export const BACKEND = { url: location.origin, key: "demo" };' })) }],
    });
  return outputFiles[0].text;
}

async function serve({ port = 8766, lifetime = 3600, log = () => {} } = {}) {
  const database = await createDatabase(),
    script = await demoBundle(),
    codes = new Map(),
    // Only a hash of each token is kept, by kind.
    tokens = new Map(),
    keep = (token, entry) => tokens.set(createHash("sha256").update(token).digest("hex"), entry),
    find = (token, kind) => {
      const entry = tokens.get(createHash("sha256").update(token || "").digest("hex"));
      return entry?.kind === kind && entry.until > Date.now() ? entry : null;
    },
    session = (user) => {
      const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url"),
        now = Math.floor(Date.now() / 1000),
        access_token = [part({ alg: "HS256", typ: "JWT" }), part({ sub: user.id, role: "authenticated", exp: now + lifetime, jti: randomUUID() }), "demo"].join("."),
        refresh_token = randomUUID();
      keep(access_token, { kind: "access", user, until: Date.now() + lifetime * 1000 });
      keep(refresh_token, { kind: "refresh", user, until: Infinity });
      return { access_token, refresh_token, token_type: "bearer", expires_in: lifetime, expires_at: now + lifetime, user: { ...user, aud: "authenticated", app_metadata: {}, user_metadata: {} } };
    };

  const routes = {
    async "/auth/v1/otp"({ email, create_user, data }) {
      email = String(email).trim().toLowerCase();
      if (!/^\S+@\S+\.\S+$/.test(email)) return [400, { code: "validation_failed", message: "Unable to validate email address" }];
      const known = (await database.db.query("select id from auth.users where email = $1", [email])).rows[0];
      if (!known) {
        if (!create_user) return [422, { code: "otp_disabled", message: "Signups not allowed for otp" }];
        try {
          await database.signUp(email, data?.invite);
        } catch (error) {
          return [error.status || 500, { code: "unexpected_failure", message: error.message }];
        }
      }
      const code = String(Math.floor(Math.random() * 1e6)).padStart(6, "0");
      codes.set(email, code);
      log("Code for " + email + ": " + code);
      return [200, {}];
    },
    async "/auth/v1/verify"({ email, token }) {
      email = String(email).trim().toLowerCase();
      if (!codes.has(email) || codes.get(email) !== token) return [403, { code: "otp_expired", message: "Token has expired or is invalid" }];
      codes.delete(email);
      return [200, session((await database.db.query("select id, email from auth.users where email = $1", [email])).rows[0])];
    },
    async "/auth/v1/token"({ refresh_token }) {
      const entry = find(refresh_token, "refresh");
      return entry ? [200, session(entry.user)] : [400, { code: "refresh_token_not_found", message: "Invalid Refresh Token" }];
    },
    async "/auth/v1/logout"() {
      return [204];
    },
  };

  const server = http.createServer(async (request, response) => {
    const send = (status, body, type = "application/json") => {
      // With this header, the app's auth library reads error codes the way it does from the real service.
      response.writeHead(status, { "x-supabase-api-version": "2024-01-01", "content-type": type, "cache-control": "no-store", "x-content-type-options": "nosniff" });
      response.end(body === undefined ? undefined : type === "application/json" ? JSON.stringify(body) : body);
    };
    try {
      const { pathname } = new URL(request.url, "http://localhost");
      if (request.method === "POST") {
        let text = "";
        for await (const chunk of request) text += chunk;
        const body = text ? JSON.parse(text) : {};
        if (routes[pathname]) return send(...(await routes[pathname](body)));
        const name = pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/)?.[1];
        if (!name) return send(404, { message: "Not found" });
        const bearer = request.headers.authorization?.replace(/^Bearer /, ""),
          entry = bearer && find(bearer, "access");
        if (bearer && !entry) return send(401, { message: "JWT expired" });
        try {
          const result = await database.rpc(entry?.user.id, name, body);
          return result === "" || result == null ? send(204) : send(200, result);
        } catch (error) {
          return send(error.code === "42501" ? 403 : 400, { code: error.code, message: error.message });
        }
      }
      if (pathname === "/") return response.writeHead(302, { location: "/app.html" }).end();
      if (pathname === "/device.js") return send(200, script, "text/javascript");
      const file = path.join(web, path.normalize(decodeURIComponent(pathname))),
        type = TYPES[path.extname(file)];
      // Without the offline worker, a rebuilt demo is never hidden behind a cached one.
      if (!file.startsWith(web + path.sep) || !type || pathname === "/offline-worker.js") return send(404, "Not found", "text/plain");
      return send(200, await readFile(file), type);
    } catch (error) {
      send(error.code === "ENOENT" ? 404 : 500, { message: error.message });
    }
  });
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve));
  return { ...database, codes, port: server.address().port, close: () => new Promise((resolve) => (server.closeAllConnections(), server.close(resolve))) };
}

// Someone to be friends with, so there's something to look at with one account.
async function addRobin({ rpc, signUp, ownerInvite }) {
  const code = await ownerInvite(),
    robin = await signUp("robin@example.com", code);
  await rpc(robin, "join_kestrel", { code, handle: "robin", name: "Robin" });
  await rpc(robin, "publish_card", {
    card: {
      look: { paint: "paint-glacier", lens: "lens-mint", spark: "spark-bolts", scene: "scene-workshop", accessory: "accessory-none", ability: "ability-none", friend: "friend-pip", chassis: "chassis-lynx" },
      sector: 4, streak: 12, bolts: 4310, workouts: 27, day: new Date().toLocaleDateString("en-CA"),
    },
  });
  return { id: robin, invite: await rpc(robin, "new_invite") };
}

// Real invites work once. The demo's own code never runs out and is the same every time, so there's nothing to copy.
const DEMO_CODE = "DEMO-DEMO";
async function keepDemoCode({ db }, { id, invite }) {
  await db.query("update kestrel.invites set code_hash = kestrel.hash_code($1), expires_at = 'infinity' where code_hash = kestrel.hash_code($2) and created_by = $3", [DEMO_CODE, invite, id]);
  await db.exec(`
    create function kestrel.never_used() returns trigger language plpgsql as $$ begin new.used_at := null; new.used_by := null; return new; end $$;
    create trigger never_used before update on kestrel.invites for each row when (new.code_hash = kestrel.hash_code('${DEMO_CODE}')) execute function kestrel.never_used();`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const server = await serve({ port: Number(process.env.PORT) || 8766, log: console.log });
  await keepDemoCode(server, await addRobin(server));
  console.log(`
Friends demo. Nothing here is real, and it's all gone when you stop it.

  1. Open http://127.0.0.1:${server.port} and choose Friends, then "I have an invite".
  2. Enter the invite ${DEMO_CODE} and any made-up email. The sign-in code is then printed here.
     You start out as friends with Robin.
  3. For a second person, open http://localhost:${server.port}, which has its own journal and login.
     Use ${DEMO_CODE} again, or an invite made in the first window.
`);
}

export { createDatabase, serve, addRobin };

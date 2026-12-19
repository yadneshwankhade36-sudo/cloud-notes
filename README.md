# Cloud Notes

A secure, cloud-based note-taking app. Register on one device, write notes, then
sign in on another device and everything is there — notes are stored in
**PostgreSQL** (via the Drizzle ORM) and every query is scoped to the signed-in user.

Built with 100% open-source technology. No paid APIs or services are required.

## Features

- Email/password registration and login (Better Auth, secure password hashing)
- Create, edit, delete notes (delete moves to Trash; Trash supports restore and
  permanent delete)
- Search by title or content, pin important notes, archive finished notes
- Autosave with debounce + manual **Save now**, with Saving/Saved indicators
- Creation and modification dates on every note, word count in the editor
- Distraction-free slide-in editor; responsive sidebar on desktop, drawer + FAB
  on mobile
- Light/dark mode (persisted preference), glassmorphism + neumorphism design,
  blue→violet palette, Framer Motion micro-animations
- Settings: edit profile name, change password (other sessions revoked), theme,
  sign out
- Forgot/reset password (local-development flow — see below)

## Tech stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling / UI | Tailwind CSS, shadcn/ui-style components (`components/ui`), Lucide icons, Framer Motion |
| Backend | Next.js API Routes + server-side session checks |
| Database | PostgreSQL, Drizzle ORM (`lib/db/schema.ts`) |

> **Why Drizzle instead of Prisma?** The original design used Prisma, but
> Prisma 6's prebuilt query/schema engines are glibc/x86-64 binaries that
> cannot execute in the Android/Termux environment this app is developed and
> run in (verified: `exec format error`). Drizzle is pure TypeScript talking
> to PostgreSQL via the `pg` driver, so it runs identically everywhere —
> including inside Docker on a normal Linux server.
| Auth | Better Auth (email/password, hashed passwords, persistent sessions) |
| Infra | Docker Compose (PostgreSQL) or a local native PostgreSQL |

## Quick start (Docker — e.g. macOS / Windows / Linux desktop)

Requirements: Node.js ≥ 20, pnpm, Docker.

```bash
pnpm install
cp .env.example .env.local
cp .env.example .env            # (drizzle-kit also reads DATABASE_URL from .env)
# edit both files: set a real BETTER_AUTH_SECRET (openssl rand -base64 32)

docker compose up -d db         # PostgreSQL on localhost:5432
pnpm db:push                    # create tables from lib/db/schema.ts
pnpm dev                        # http://localhost:3000
```

## Quick start (Android / Termux — no Docker available)

This repo was also developed and verified in an Android (Termux) environment
where Docker cannot run. There, PostgreSQL runs natively:

```bash
pkg install postgresql          # once (if prompted about openssl.cnf, keep yours)
pnpm install
cp .env.example .env.local && cp .env.example .env
# set DATABASE_URL=postgresql://postgres@localhost:5432/cloud_notes?schema=public
# and a real BETTER_AUTH_SECRET in both files

bash scripts/local-postgres.sh start   # init + start local PG, create cloud_notes DB
pnpm db:push
pnpm dev                               # http://localhost:3000
bash scripts/local-postgres.sh stop    # stop the local database when done
```

> **Serving on Android (fast path):** `next build` needs the proot Ubuntu
> container (Next's SWC compiler has no Android build), but the production
> server then runs natively in Termux — much faster than under proot:
>
> ```bash
> # 1. build inside Ubuntu (SWC linux-arm64):
> proot-distro login ubuntu --bind "$PWD":/root/cloud-notes -- bash -c \
>   'export PATH=/root/tools/node/bin:$PATH; cd /root/cloud-notes; pnpm build'
> # 2. restore native node_modules links + serve natively:
> pnpm install && pnpm start           # http://localhost:3000
> ```
>
> Data location: PostgreSQL cluster in `.pgdata/` on this machine — tables
> `user` (hashed passwords), `session`, `note`. Another device on the same
> Wi-Fi opens `http://<this-device-ip>:3000` and signs in with the same
> account to see the same notes.

## Environment variables

See `.env.example`. The important ones:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string (server-only; never exposed to the browser) |
| `BETTER_AUTH_SECRET` | Long random secret for signing sessions/tokens |
| `BETTER_AUTH_URL` | Public base URL of the app, e.g. `http://localhost:3000` |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Optional extra comma-separated origins |

Keep `.env` and `.env.local` out of git (already git-ignored).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Production build (`next build`) |
| `pnpm start` | Run the production server |
| `pnpm typecheck` | TypeScript check (`tsc --noEmit`) |
| `pnpm db:push` | Sync the database schema (creates tables) |
| `pnpm db:generate` | Generate SQL migration files from the schema |
| `pnpm db:migrate` | Apply generated migrations |
| `pnpm db:studio` | Open Drizzle Studio against the database |
| `pnpm db:local` / `pnpm db:local:stop` | Start/stop the no-Docker local PostgreSQL (Termux script) |
| `bash scripts/backup.sh` | Dump the database to `backups/` (keeps 14 days) |

## How cross-device sync works

There is no device-local database. Notes are rows in PostgreSQL with a
`userId`. Every API request:

1. Resolves the Better Auth session cookie server-side.
2. Rejects unauthenticated requests with `401`.
3. Runs database queries restricted with `where userId = session.user.id`
   (updates/deletes are owner-scoped too, so another user's note always
   looks like "not found").

So: register and write on Device A → sign in with the same account on Device B →
the same server-side notes are returned. Try two browser profiles/windows to see
it: create a note in one, refresh in the other.

Editing safety: autosave is debounced (900 ms) and shows Saving/Saved/Error.
If a save fails (network), the editor keeps your text, shows "Save failed —
tap Save now", and lets you retry manually.

## Security notes

- Passwords are hashed by Better Auth (scrypt) — never stored in plain text.
- Sessions are httpOnly cookies validated against PostgreSQL on every request;
  the middleware cookie check is only a fast redirect, the API/layout always
  re-check the real session.
- Input is validated with zod on the API and in forms (field-level errors).
- API errors are generic; database details are never sent to the client.
- `DATABASE_URL` and `BETTER_AUTH_SECRET` are server-only env vars.

## Forgot password (email limitation)

Email/password auth is used instead of Google OAuth (which needs external
credentials). Reset mail is handled by `lib/mailer.ts`: when `SMTP_HOST` (plus
`SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`) is set, reset emails are
sent via SMTP (nodemailer); when it is not set — local development — the reset
link is printed to the **server console** instead. Set the SMTP variables in
your deployment environment to enable real delivery. Reset links expire
(Better Auth default) and are single-purpose tokens stored hashed in the
`Verification` table.

## Making money with Google AdSense (ready-made)

An ad slot is already built into the landing page (`components/ads/ad-slot.tsx`).
To start earning:

1. Create a free account at <https://adsense.google.com> and add your site for
   review (AdSense checks that the site is publicly reachable — a stable
   hosting URL/domain works best; the temporary tunnel URL changes on restart).
2. After approval, copy your **Publisher ID** (`ca-pub-…`) and create a
   **Display ad** unit to get its **slot ID**.
3. Paste both into `.env.local` (exact path:
   `cloud-notes/.env.local`):

   ```env
   NEXT_PUBLIC_ADSENSE_CLIENT="ca-pub-1234567890123456"
   NEXT_PUBLIC_ADSENSE_SLOT="1234567890"
   ```

4. Restart/rebuild the app (or tell the agent "rebuild"). The placeholder box
   is replaced by real ads automatically; the AdSense script loads from
   `app/layout.tsx` only when a real client ID is configured.

**How you get paid (redeem path):** earnings accumulate in your AdSense
dashboard. In AdSense → **Payments**, add your bank account and verify your
identity (Google mails a PIN). Once earnings cross the $100 threshold, Google
sends a monthly wire transfer (around the 21st) **directly to your bank** —
there is nothing to redeem in the app; AdSense pays you.

## Project structure

```
app/
  login/ register/ forgot-password/ reset-password/   auth pages
  dashboard/                                           protected app (server-checked)
  api/auth/[...all]/                                   Better Auth handler
  api/notes/route.ts                                   list (view+search+counts), create
  api/notes/[id]/route.ts                              get / patch / soft+permanent delete
  layout.tsx  page.tsx  globals.css
components/
  ui/            shadcn/ui-style primitives (button, input, card, …)
  auth/          auth forms + shell
  notes/         note card + autosaving editor
  dashboard/     dashboard shell + settings panel
  sidebar/       sidebar navigation
lib/
  auth.ts        Better Auth server config (Drizzle adapter)
  auth-client.ts Better Auth browser client
  db/index.ts    Drizzle client + pg connection pool
  db/schema.ts   User/Session/Account/Verification (Better Auth) + Note tables
  session.ts     server-side getSession helper
  notes.ts       note types/view helpers, date + word-count utilities
docker-compose.yml                PostgreSQL 16 for local dev
scripts/local-postgres.sh         Docker-free local PostgreSQL (Termux/Android)
.env.example                      environment template
```

## Moving the data off this phone (cloud database)

Locally, PostgreSQL runs in `.pgdata/` on this machine — if the machine dies,
the app (and its database) goes down with it. To make data survive independently:

1. Create a free hosted PostgreSQL (e.g. [Neon](https://neon.tech) or
   [Supabase](https://supabase.com) — both offer free tiers with pooled
   connection strings that work with the `pg` driver; see `.env.cloud.example`).
2. Run the migration (schema + all data, then row-count verification):

   ```bash
   CLOUD_DATABASE_URL="postgresql://USER:PASS@HOST/DB?sslmode=require" \
     bash scripts/migrate-to-cloud.sh
   ```

3. Set `DATABASE_URL` in `.env.local` to the cloud connection string and
   restart the app. From then on, logins and notes are stored in the cloud
   database; this machine only serves the web pages (e.g. via Cloudflare
   Tunnel). Backups of the cloud DB can still be taken at any time with
   `scripts/backup.sh` pointed at it via `PGHOST`/`PGPORT`/`PGUSER`/`PGDATABASE`.

## Production deployment

1. Provision PostgreSQL (your own server, a container, or any managed
   PostgreSQL — the app only needs a connection string).
2. Set `DATABASE_URL`, a strong `BETTER_AUTH_SECRET`, and
   `BETTER_AUTH_URL=https://your-domain` in the server environment.
3. Wire a real SMTP mailer into `sendResetPassword` (see above).
4. Easiest: `docker compose up -d --build` (builds the `Dockerfile`, pushes the
   schema, serves on port 3000; set `BETTER_AUTH_SECRET`/`BETTER_AUTH_URL` and
   optional `SMTP_*` in the environment). Or without Docker:
   `pnpm install --frozen-lockfile && pnpm db:push && pnpm build && pnpm start`
   behind your reverse proxy (HTTPS is required for secure cookies:
   Better Auth automatically uses `__Secure-` prefixed cookies over HTTPS).
5. Restarting: stop the Node process and run `pnpm start` again; restart the
   database with `docker compose restart db` (or your provider's controls).
   Data persists in the PostgreSQL volume (`cloud_notes_pgdata`).

## License

MIT — use, modify and self-host freely.

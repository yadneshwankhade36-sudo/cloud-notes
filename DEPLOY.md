# Deploy Cloud Notes to the cloud (phone-independent)

Goal: the website keeps working even when this phone is off. That needs two
free accounts (using "Sign in with GitHub/Google" buttons — about 2 minutes
total, no card), then the app runs on the host's servers with data in a cloud
database. Your AdSense publisher ID (`ca-pub-9551848441338164`) is already in
the code config — after deploy, add the new host domain as a site in AdSense.

## Step 1 — Free cloud PostgreSQL (Neon)

1. Go to <https://neon.tech> → **Sign up with GitHub**.
2. Create a project (any name/region).
3. Click **Connect** → copy the **pooled connection string**
   (`postgresql://...@...neon.tech/...?sslmode=require`).
4. Send that connection string to the agent — it pushes the schema
   (`drizzle-kit push`) and optionally migrates your existing local data
   (`scripts/migrate-to-cloud.sh`).

## Step 2 — Deploy the app (Vercel, free)

1. Go to <https://vercel.com> → **Sign up with GitHub**.
2. **Add New → Project** → import `cloud-notes` (this repo).
3. Before deploying, open **Environment Variables** and add:

   | Key | Value |
   | --- | --- |
   | `DATABASE_URL` | Neon pooled connection string from Step 1 |
   | `BETTER_AUTH_SECRET` | any long random string (e.g. from `openssl rand -base64 32`) |
   | `NEXT_PUBLIC_ADSENSE_CLIENT` | `ca-pub-9551848441338164` |

4. Deploy. After the first deploy Vercel shows your URL
   (`<project>.vercel.app`); add one more variable and redeploy:
   `BETTER_AUTH_URL=https://<project>.vercel.app`.
5. Done — the site now runs 24×7 independent of any phone. Pushes to `main`
   auto-deploy new versions.

Alternatives that also work with this repo: Render (uses the `Dockerfile`),
Railway, Fly.io — same environment variables. A Docker image is also built on
every push to `main` by GitHub Actions and published to GHCR
(`ghcr.io/<owner>/cloud-notes:latest`).

## Step 3 — AdSense on the new domain

In AdSense → **Sites** → add the new `*.vercel.app` (or your custom domain)
site. The ad code/publisher ID is identical; Google reviews the new site, and
the temporary tunnel domain can be ignored afterwards.

## Optional — custom `.com` domain

Buy any `.com` at a registrar (~₹800–1,000/year), then in Cloudflare/Vercel
dashboard attach it to the project (add the DNS CNAME they show you). No code
changes needed.

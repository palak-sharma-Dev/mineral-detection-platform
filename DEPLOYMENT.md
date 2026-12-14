# Production deployment

## Architecture

The application is a Next.js frontend and a separate Express/TypeScript API. MongoDB setup is intentionally postponed: the backend starts without it, reports liveness from `/health`, and returns HTTP 503 for database-backed API routes until a database is configured. Once MongoDB is available, the optional mineral-analysis service can remain unconfigured; the UI reports that analysis is unavailable and no predictions are fabricated.

- **Frontend:** Netlify, using its automatically managed OpenNext adapter for Next.js.
- **Backend:** Render web service using `backend/` as its root directory.
- **Database:** MongoDB can be connected later; no MongoDB service or credentials are needed for this deployment phase.
- **Image storage:** Render persistent disk mounted at `/var/data`, with uploads in `/var/data/uploads`.

Netlify documents zero-configuration support for Next.js App Router, SSR, route handlers, and image optimization. Do not enable static export or install/pin the legacy Next.js adapter. No `netlify.toml` is required. The root [.nvmrc](./.nvmrc) selects Node.js 22 for Netlify builds.

The Render Blueprint is [render.yaml](./render.yaml). It uses the documented paid `0.5c-512mb` plan because persistent disks are not available on Render's free web-service plan. Verify current pricing before deploying.

The existing GitHub repository still has `master` as its default branch, but the deployment-ready `main` branch has been pushed without overwriting its history. Select `main` as the production branch in Netlify.

## Environment variables

### Netlify

| Variable | Required | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Render API URL including `/api`, e.g. `https://<render-service>.onrender.com/api`. This is public browser configuration; do not put secrets here. |

Set this in Netlify's Production deploy context before the build. Configure deploy previews only if they should call the production API.

### Render (private environment)

| Variable | Required | Value |
| --- | --- | --- |
| `MONGODB_URI` | No, deferred | Add a MongoDB connection string later to enable database-backed APIs. |
| `JWT_SECRET` | Yes | Long, random private signing secret. The Blueprint generates one. |
| `CORS_ORIGIN` | Yes | Exact HTTPS Netlify/custom-domain origins, comma-separated without paths. Wildcards and non-HTTPS production origins are rejected. |
| `NODE_ENV` | Yes | `production`. |
| `PORT` | Yes at runtime | Supplied by Render automatically. Locally it defaults to `4000`. |
| `UPLOADS_DIR` | Yes for persistent uploads | `/var/data/uploads`; set by the Blueprint. |

Razorpay credentials are not required at startup; add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` only if payments are enabled. AI credentials are not required.

Use [frontend `.env.example`](./.env.example) and [backend `.env.example`](./backend/.env.example) as templates. Never commit actual `.env` files or put backend secrets in Netlify.

## Local production checks

Prerequisites: Node.js 20.19+ and npm to build/run both apps. From the project root:

```powershell
npm ci
npm run typecheck
npm run build
npm ci --prefix backend
npm run typecheck --prefix backend
npm run build --prefix backend
```

Running the backend requires a private `JWT_SECRET`; MongoDB is optional. With MongoDB absent, `/health` returns HTTP 200 with `"database":"disconnected"`, while database-backed `/api` routes return HTTP 503 with a clear message. Authentication is not bypassed when MongoDB is available.

To serve the built frontend locally, configure `NEXT_PUBLIC_API_URL` at build time and run:

```powershell
npm run start
```

## Deployment steps

1. Connect the existing `palak-sharma-Dev/mineral-detection-platform` repository to Netlify and Render. Select the already-pushed `main` branch as Netlify's production branch.
2. In Render, deploy the root `render.yaml` Blueprint. It tracks `main` and auto-deploys each commit. Set `CORS_ORIGIN` to the exact HTTPS Netlify origin (or a temporary HTTPS origin until the site is created); the Blueprint generates `JWT_SECRET` and attaches the persistent disk. No `MONGODB_URI` is requested or needed now.
3. In Netlify, import the same repository and set **Base directory** to the repository root, **Build command** to `npm run build`, and **Production branch** to `main`. Leave Next.js publish output to the framework adapter; do not use static export. Add `NEXT_PUBLIC_API_URL=https://<render-service>.onrender.com/api` to the Production environment before building. This public variable is embedded at build time. Netlify installs from the root `package-lock.json`; `.nvmrc` selects Node 22.
4. Once the Netlify site URL is known, set Render `CORS_ORIGIN` to that exact origin (and any custom-domain origin), then restart/redeploy the API.
5. Keep Netlify continuous deployment enabled. Subsequent pushes to `main` will automatically build and publish the site without a laptop process.
6. Verify `https://<render-service>.onrender.com/health` returns HTTP 200 and JSON with `"status":"ok"` and `"database":"disconnected"`. Database-backed APIs should return HTTP 503 until MongoDB is configured; do not test sign-in or persisted workflows as available before then.

## Remaining dependencies and limitations

- Netlify and Render still need authorization to the existing GitHub repository, and Netlify must use `main` as its production branch.
- Database-backed features remain unavailable until MongoDB is configured later.
- Render persistent disk requires a paid plan and is not shared across multiple service instances.
- Mineral analysis remains unavailable until a real compatible AI service is configured. Expert-review APIs/role support are also absent; the UI reports this explicitly.
- Razorpay integration has not been tested with provider credentials.
- Local builds do not verify deployed Netlify, Render, Atlas, CORS, payment, or AI connectivity.

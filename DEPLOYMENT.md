# Production deployment

## Architecture

The application is a Next.js frontend and a separate Express/TypeScript API. The mineral-analysis service is optional: without AI credentials, images are saved and the UI reports that analysis is unavailable; no predictions are fabricated.

- **Frontend:** Netlify, using its automatically managed OpenNext adapter for Next.js.
- **Backend:** Render web service using `backend/` as its root directory.
- **Database:** MongoDB Atlas.
- **Image storage:** Render persistent disk mounted at `/var/data`, with uploads in `/var/data/uploads`.

Netlify documents zero-configuration support for Next.js App Router, SSR, route handlers, and image optimization. Do not enable static export or install/pin the legacy Next.js adapter. No `netlify.toml` is required. The root [.nvmrc](./.nvmrc) selects Node.js 22 for Netlify builds.

The Render Blueprint is [render.yaml](./render.yaml). It uses the `starter` plan because persistent disks are not available on Render's free web-service plan. Verify current pricing before deploying.

The existing GitHub repository currently has `master` as its default branch and does not have a `main` branch. A `main` branch must be created/pushed before selecting it as Netlify's production branch. Preserve remote history; never force-push.

## Environment variables

### Netlify

| Variable | Required | Value |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Yes | Render API URL including `/api`, e.g. `https://<render-service>.onrender.com/api`. This is public browser configuration; do not put secrets here. |

Set this in Netlify's Production deploy context before the build. Configure deploy previews only if they should call the production API.

### Render (private environment)

| Variable | Required | Value |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string for a least-privilege app user. |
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

Running the backend requires a real `MONGODB_URI` and private `JWT_SECRET` in `backend/.env`. `/health` returns HTTP 200 only while MongoDB is connected. AI is optional.

To serve the built frontend locally, configure `NEXT_PUBLIC_API_URL` at build time and run:

```powershell
npm run start
```

## Deployment steps

1. Connect the existing `palak-sharma-Dev/mineral-detection-platform` repository to Netlify and Render. The repository currently has `master` and `agent-side-only-f496`, but no `main`; create/push `main` from the existing history and select it as Netlify's production branch.
2. Create the MongoDB Atlas database/user and configure its network allowlist for Render. Keep the connection URI out of source control.
3. In Render, deploy the root `render.yaml` Blueprint. Supply `MONGODB_URI`; set `CORS_ORIGIN` temporarily to an exact HTTPS origin until Netlify provides its URL. The Blueprint generates `JWT_SECRET` and attaches the persistent disk. Confirm uploads use `/var/data/uploads`.
4. In Netlify, import the same repository and set **Base directory** to the repository root, **Build command** to `npm run build`, and **Production branch** to `main`. Leave Next.js publish output to the framework adapter; do not use static export. Add `NEXT_PUBLIC_API_URL=https://<render-service>.onrender.com/api` to the Production environment. Netlify will install from the root `package-lock.json`; `.nvmrc` selects Node 22.
5. After Netlify provides its `*.netlify.app` URL, set Render `CORS_ORIGIN` to that exact origin (and any custom-domain origin), then restart/redeploy the API.
6. Keep Netlify continuous deployment enabled. Subsequent pushes to `main` will automatically build and publish the site without a laptop process.
7. Verify `https://<render-service>.onrender.com/health` returns HTTP 200 and `{"status":"ok"}`. Test the live site, authentication, profile updates, upload/unavailable-analysis state, history, reports, admin pages, and browser CORS/API requests.

## Remaining dependencies and limitations

- GitHub write authentication and the `main` branch still need to be established; the local workspace was not a Git checkout when inspected.
- MongoDB Atlas and its production URI must be provisioned by you.
- Render persistent disk requires a paid plan and is not shared across multiple service instances.
- Mineral analysis remains unavailable until a real compatible AI service is configured. Expert-review APIs/role support are also absent; the UI reports this explicitly.
- Razorpay integration has not been tested with provider credentials.
- Local builds do not verify deployed Netlify, Render, Atlas, CORS, payment, or AI connectivity.

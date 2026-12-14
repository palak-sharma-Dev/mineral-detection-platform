# Backend integration and compatibility report

## Source and architecture

The backend was extracted from `C:\Users\palak\OneDrive\Desktop\garudai-mineral-detection-platform (2).zip`, internal path `garudai-mineral-detection-platform\backend\`, into this project's `backend/` directory. The archive's `.env`, `.git`, `node_modules`, `dist`, and uploaded image data were excluded. The frontend remains the root Next.js application.

The backend is Node.js/TypeScript with Express, Mongoose, Multer, JWT, bcrypt, Undici, and Razorpay. Entry points are [backend/src/server.ts](./backend/src/server.ts) and [backend/src/app.ts](./backend/src/app.ts). API routes are under `/api`; `/health` is outside that prefix.

## Frontend route compatibility

| Frontend operation | Backend route | Result |
| --- | --- | --- |
| Register / login / current user | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Present; token and `{ status, data }` response shapes match. |
| Edit profile | `PATCH /api/auth/me` with `{ name, email }` | Implemented with authentication, validation, normalized email, duplicate-email handling, and updated user response. |
| Upload image/location | `POST /api/upload` | Present; multipart field `image`, optional `latitude` and `longitude`. Images are stored under `UPLOADS_DIR`; 5 MiB limit, JPEG/JPG/PNG MIME types. |
| AI status and result | `GET /api/predict/status/:jobId`, `GET /api/predict/result/:jobId` | Present for a configured AI service. With no AI configuration, the image is saved and marked unavailable; no prediction is fabricated. |
| User history | `GET /api/history`, `GET /api/history/:id` | Present and user-scoped; upload location metadata is retained. |
| Snapshots | `GET /api/snapshots` | Present; returns the latest ten snapshots for the authenticated user. |
| Reports | `GET /api/reports`, `GET /api/reports/:id`, `GET /api/reports/:id/download` | Present. List/detail responses populate linked upload metadata/location; the frontend upload-to-report lookup handles the populated ID shape. |
| Dashboard | `GET /api/dashboard` | Present; customer and admin roles can view their own dashboard data. Admin login now defaults to `/admin`. |
| Admin dashboard and operations | `GET /api/admin/dashboard`, `GET /api/admin/analytics`, `GET /api/admin/users`, user activate/deactivate/delete routes, and `GET /api/admin/subscriptions` | Present and admin-authorized. |
| Expert review | `GET /api/expert/reports`, `GET /api/expert/reports/:reportId`, `PATCH /api/expert/reports/:reportId/review` | Not implemented by the backend; the expert role is not supported. The frontend detects the missing API and explains that expert review is unavailable instead of leaving a broken queue. No review behavior is mocked. |
| Subscription/payment | `GET /api/subscription/status`, `POST /api/subscription/create-order`, `POST /api/subscription/verify` | Present. Razorpay credentials are optional at startup; payment behavior was not tested against Razorpay. |

The frontend's multipart field names and coordinates align with the upload API. The frontend enforces JPG/PNG selection; the backend also enforces a 5 MiB limit.

## Optional AI service contract

No Python service, model weights, or inference server was present in the archive. AI credentials are not required for backend startup. If a compatible real model service is configured later, the existing client expects:

1. `POST {AI_BASE_URL}/predict/image`, bearer authorization using `AI_API_KEY`, and multipart field `image`; response JSON must contain a non-empty `jobId`.
2. `GET {AI_BASE_URL}/predict/status/{jobId}`; response fields are `status` and optional `message`/`error`. The backend recognizes `pending`, `running`, `completed`, and `failed`.
3. `GET {AI_BASE_URL}/predict/result/{jobId}`; response must have `status: "completed"` and a `prediction` object. The backend consumes `detectedMinerals` (string array), `confidenceScore` (number), and optional `summary`.

The backend polls up to 12 times at 10-second intervals in the API process. On success it saves the real prediction and attempts report/snapshot creation. Without a configured service or if it cannot accept a job, it saves the uploaded image, returns `aiUnavailable`, and reports that analysis is unavailable. It never substitutes dummy mineral results. No live AI integration was tested.

The existing multipart client was corrected to send image bytes and let Undici generate the multipart boundary. A local synthetic multipart check verified those mechanics only; it did not call an AI service or produce predictions.

## Production configuration and remaining limits

- **MongoDB:** `MONGODB_URI` is optional for startup. With no URI, the API still serves `/health` with HTTP 200 and reports `"database":"disconnected"`; database-backed `/api` requests receive HTTP 503. Configure `MONGODB_URI` later to enable those routes. Failed initial connections are logged, and the process continues running.
- **Image storage:** Multer uses disk storage under `UPLOADS_DIR`. The Render Blueprint mounts persistent storage at `/var/data` and sets `/var/data/uploads`. Render persistent disks require a paid service plan and are not shared across multiple service instances.
- **Authentication:** passwords are bcrypt-hashed; JWTs use `JWT_SECRET` and expire after seven days. The browser stores bearer tokens in `localStorage`. Deactivated accounts are now rejected by authentication middleware.
- **CORS:** production requires explicit comma-separated HTTPS origins in `CORS_ORIGIN`; wildcards and paths are rejected. Development defaults to `http://localhost:3000`.
- **Payments:** `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` are only needed if payment features are enabled. Keep them private and configure them only on the backend host.
- **Environment examples:** root `.env.example` contains only `NEXT_PUBLIC_API_URL`; `backend/.env.example` has local backend values and no AI credentials. Actual `.env` files remain excluded.
- **Dependencies:** `npm audit fix` was used without `--force`. Mongoose was upgraded to v9 to address the critical MongoDB driver advisory; backend now requires Node.js `>=20.19.0`. Frontend and backend production dependency audits report zero vulnerabilities. The full backend audit still reports three moderate advisories in dev-only `ts-node-dev`/`glob` dependencies; no compatible fix is currently available.
- **Deployment:** [render.yaml](./render.yaml) configures the Express service on `main` with automatic deployment and a persistent disk. Netlify should use the repository root with its automatic OpenNext adapter and set `NEXT_PUBLIC_API_URL` before production builds. The `main` branch is pushed; Netlify/Render dashboard configuration remains. MongoDB setup is postponed and is not required for backend health or frontend rendering.

## Verification performed

- `npm run typecheck` and `npm run build` pass for the frontend.
- `npm run typecheck --prefix backend` and `npm run build --prefix backend` pass for the backend.
- `npm audit --omit=dev` and `npm audit --omit=dev --prefix backend` report zero vulnerabilities.
- No MongoDB URI, Razorpay credentials, AI URL/key, or hosting authentication was available. Database, payment, AI, and public deployment connectivity were not claimed or tested.

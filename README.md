# Garud AI — Mineral Detection Platform

![Garud AI](./assets/icons/og-image.jpg)

An AI-assisted mineral identification platform that connects image uploads, location metadata, prediction processing, and result management through a web application.

> **Note:** Mineral predictions are returned by a separately configured AI service. This application manages the user-facing workflow and should be treated as a decision-support tool, not as a replacement for geological fieldwork or laboratory confirmation.

## Project Overview

The platform allows registered users to upload mineral or rock images, associate location information, follow the prediction process, and review the results returned by the connected AI service. The application also includes user history, reports, snapshots, subscription workflows, and an administrative area.

This is a collaborative project. My role in the project was **Full-Stack Developer**, contributing across the frontend and backend rather than claiming sole ownership of the entire codebase.

## Key Features

- **User authentication:** Registration and login with token-based authentication.
- **Image upload:** Upload images through the web interface, with upload progress handling.
- **Location metadata:** Uses GPS information available in image EXIF metadata, or user-selected latitude and longitude when supplied.
- **AI prediction workflow:** Sends uploaded images to the configured AI service, tracks the job status, and retrieves the completed response.
- **Prediction results:** Displays information returned by the AI service, including detected mineral names and confidence information when provided by the service.
- **History and snapshots:** Keeps records that users can revisit through the application.
- **Reports:** Generates report records and supports downloading report data in JSON format.
- **Admin area:** Includes user and platform management views, including user status actions and activity summaries.
- **Subscriptions:** Includes monthly/annual subscription flows with Razorpay integration when payment credentials are configured.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript |
| Styling | Tailwind CSS 4, CSS |
| Mapping | Leaflet, React Leaflet |
| Backend | Node.js, Express, TypeScript |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT), bcryptjs |
| File handling | Multer, EXIF metadata parsing |
| AI integration | External AI prediction service over HTTP |
| Payments | Razorpay |

## Application Workflow

```text
User
  |
  v
Next.js Frontend
  |
  |  Authenticated API request / image upload
  v
Express Backend  <------>  MongoDB
  |
  |  Submit image for prediction
  v
Configured AI Service
  |
  |  Job status and prediction response
  v
Backend saves result, report and snapshot data
  |
  v
Frontend displays the available results
```

## Repository Structure

```text
mineral-detection-platform/
├── assets/                 # Branding and image assets
├── public/                 # Frontend public assets
├── src/
│   ├── app/                # Next.js routes and pages
│   ├── components/         # UI, layout and page sections
│   ├── context/            # Application context, including auth
│   ├── lib/                # API and payment helpers
│   └── types/              # TypeScript types
├── backend/
│   ├── src/
│   │   ├── config/         # Database and environment configuration
│   │   ├── controllers/    # API request handlers
│   │   ├── middleware/     # Authentication, uploads and validation
│   │   ├── models/         # Mongoose models
│   │   ├── routes/         # Express routes
│   │   ├── services/       # AI and metadata integrations
│   │   └── server.ts       # Backend entry point
│   └── package.json
└── package.json
```

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB only when database-backed platform features are needed
- An AI prediction service only if mineral analysis is to be enabled
- Razorpay credentials only if you want to enable payment processing

### 1. Clone the repository

```bash
git clone https://github.com/palak-sharma-Dev/mineral-detection-platform.git
cd mineral-detection-platform
```

### 2. Configure the frontend

Create a `.env.local` file in the repository root:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api
```

### 3. Configure the backend

Create a `.env` file inside the `backend/` directory:

```env
PORT=4000
CORS_ORIGIN=http://localhost:3000
NODE_ENV=development

# Optional: omit while running without MongoDB
# MONGODB_URI=mongodb://127.0.0.1:27017/garudai
JWT_SECRET=replace_with_a_long_random_secret

# Optional: required only for Razorpay payment processing
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

Replace the example values with your own valid configuration. `JWT_SECRET` is required; `MONGODB_URI` is optional while database setup is postponed. Without MongoDB, the backend still starts and serves `/health`, while database-backed API requests return HTTP 503. AI service credentials are not required for startup. When MongoDB is configured without a model service, uploaded images are saved and the UI reports that analysis is unavailable without fabricating predictions. Keep environment files and private credentials out of version control.

### 4. Install dependencies

In the repository root:

```bash
npm install
```

In a second terminal:

```bash
cd backend
npm install
```

### 5. Start the backend

From the `backend/` directory:

```bash
npm run dev
```

The backend uses port `4000` by default. Its health endpoint is:

```text
http://localhost:4000/health
```

### 6. Start the frontend

From the repository root in another terminal:

```bash
npm run dev
```

Open the local URL shown by Next.js (normally `http://localhost:3000`).

## Available Scripts

### Frontend (repository root)

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the frontend for production |
| `npm run start` | Start the production server after building |
| `npm run lint` | Run ESLint |

### Backend (`backend/`)

| Command | Purpose |
|---|---|
| `npm run dev` | Start the backend in development mode |
| `npm run build` | Compile the TypeScript backend |
| `npm run start` | Start the compiled backend |

## My Contribution

**Role: Full-Stack Developer**

I contributed across the frontend and backend of the platform, working on application features and the integration between the user interface, backend APIs, database-backed workflows, and the external AI prediction service.

The repository is a collaborative project, so the overall feature list above describes the application and should not be read as a claim that every part was implemented by one person.

## Important Configuration Notes

- Mineral analysis is optional. No model is included; without a real compatible AI service, the app does not return predictions.
- Razorpay payment flows remain unavailable until valid Razorpay credentials are configured.
- Do not commit `.env`, `.env.local`, database credentials, JWT secrets, or private API keys.
- Prediction outputs depend on the connected model/service and should be independently validated before being used for operational or geological decisions.

## Deployment

The frontend is configured for Netlify's automatically managed Next.js OpenNext adapter; use the repository root, build command `npm run build`, and Node.js 22 from `.nvmrc`. Set `NEXT_PUBLIC_API_URL` in Netlify. The separate Express backend is configured for Render through `render.yaml`, with MongoDB Atlas and a persistent upload disk. See [DEPLOYMENT.md](./DEPLOYMENT.md) for environment variables and setup steps.

After connecting the existing GitHub repository and selecting `main` as Netlify's production branch, pushes to `main` trigger automatic frontend builds and deploys. The Render Blueprint also tracks `main` and auto-deploys commits to that branch.

## Repository

[View the source code on GitHub](https://github.com/palak-sharma-Dev/mineral-detection-platform)

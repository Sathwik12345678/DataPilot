# DataPilot

DataPilot analyzes CSV and Excel datasets and presents exact descriptive statistics, a per-column distribution, data quality checks, saved analysis history, and PDF export.

## What it does

- Google signup and sign in, with server-verified credentials and eight-hour access tokens. Existing password accounts can still sign in.
- Private analysis history; every history and report request checks the account owner
- CSV, XLSX, and XLS uploads up to 20 MB, 100,000 rows, and 100 columns
- Mean, median, standard deviation, quartiles, min/max, missing values, and duplicate rows
- PDF reports generated in memory without saving uploaded files or reports on the server
- Shared MongoDB request limits for signup, Google sign in, and uploads
- Account and analysis deletion

Statistics use every row. DataPilot is an exploratory analysis tool; it does not make predictions or generate AI conclusions.

## Local setup

Use Python 3.12, Node 20.19+ or 22.12+, and MongoDB.

1. Copy `backend/.env.example` to `backend/.env`. Set `MONGO_URL` and a random `SECRET_KEY` of at least 32 characters. Keep this file private. `ALLOW_PASSWORD_SIGNUP=true` is for local development; production defaults to Google-only signup.
2. From `backend`, run `python -m venv .venv`, activate it, install `pip install -r requirements.txt`, then run `uvicorn main:app --reload`.
3. Copy `frontend/.env.example` to `frontend/.env.local`. Set `VITE_API_BASE_URL=http://localhost:8000`.
4. From `frontend`, run `npm ci` and `npm run dev`.

Open `http://localhost:5173`. The API documentation is at `http://localhost:8000/docs`. `/health` checks MongoDB and returns 503 when it is unavailable.

### Google sign in

Create a **Web application** client in [Google Auth Platform](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). Add `http://localhost:5173` and your production frontend origin as **Authorized JavaScript origins**. Set the same Web client ID as `GOOGLE_CLIENT_ID` on the backend and `VITE_GOOGLE_CLIENT_ID` on the frontend. Redeploy both services after changing these values.

The Google Identity Services button sends an ID token to `POST /auth/google`. The backend verifies its signature, audience, expiry, and verified email using Google's library. A Google **client secret is not used** by this flow. Password accounts with the same email must sign in normally and link Google from their profile before using Google to sign in. [Google verification documentation](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token)

## API

| Route | Purpose |
| --- | --- |
| `POST /auth/signup`, `POST /auth/login` | Password account and session |
| `POST /auth/google`, `POST /auth/link-google` | Google sign in and explicit linking |
| `GET /auth/me`, `POST /auth/logout`, `DELETE /auth/me` | Current account, session revocation, and account deletion |
| `POST /datasets/analyze` | Upload and analyze |
| `GET /analyses`, `GET /analyses/{id}` | Paginated history and a saved analysis |
| `DELETE /analyses/{id}` | Delete one saved analysis |
| `GET /analyses/{id}/report` | Generate and download a PDF |

Except for signup and login, auth routes and all analysis routes require the app's bearer token. Password signup is disabled in production unless `ALLOW_PASSWORD_SIGNUP=true` is explicitly set. Uploads are parsed within a bounded request; raw rows are discarded after analysis. Saved summaries remain until the account owner deletes them.

## Deploy

The root `render.yaml` defines the backend with `rootDir: backend`. Set `MONGO_URL`, `FRONTEND_ORIGINS`, and `GOOGLE_CLIENT_ID` in Render. Render generates `SECRET_KEY`. Deploy `frontend` as a Vercel Vite project and set `VITE_API_BASE_URL` and `VITE_GOOGLE_CLIENT_ID` in its environment settings. The frontend must use HTTPS in production.

### Render startup: MongoDB DNS error

If Render logs `pymongo.errors.ConfigurationError: The DNS query name does not exist: _mongodb._tcp.<host>`, the hostname in Render's `MONGO_URL` has no MongoDB SRV record. The cluster may also be paused or deleted. The API creates indexes during startup and will keep failing until the connection is corrected. Render's `No open ports detected` message follows this startup failure; the start command already binds to `$PORT`.

1. In MongoDB Atlas, open the active cluster's **Connect > Drivers** page and copy its current connection string. Confirm that the cluster still exists and is running.
2. In Render, open the `datapilot-backend` service's **Environment** settings and replace `MONGO_URL` with that string, including the database username and password. URL-encode special characters in the password. Keep the connection string out of Git and logs.
3. Allow the Render service's outbound IP addresses in Atlas **Network Access**, then redeploy the service. Check that `GET /health` returns 200. If it returns 503, inspect the new Render error for authentication or network access issues.

Changing `backend/.env` only affects local runs; it does not change Render's environment variables. The repo's `.python-version` files request Python 3.12.9, but a `PYTHON_VERSION` value in Render's Environment settings takes precedence. If the build log still shows Python 3.14, set `PYTHON_VERSION=3.12.9` on the service. Python version changes do not repair an invalid MongoDB hostname.

Before deploying an existing database, back it up and run `python -m scripts.migrate_legacy` from `backend` to import analyses stored inside old user records. If accounts exist only in the old `backend/database/local_users.json` fallback, run `python -m scripts.import_local_users` first instead; it also imports their analyses. Both scripts preserve the source data. Imported reports explicitly flag metrics that the old version did not store.

See [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) for release gates.

## Checks

```text
cd backend
pip install -r requirements-dev.txt
pytest -q

cd ../frontend
npm ci
npm run lint
npm run build
```

## Limits and scaling

The 20 MB and 100,000 row limits keep requests bounded on a modest server. For larger files, move upload storage and analysis to a job queue with explicit progress and resource limits; use chunked CSV calculations where practical. Add real deployment metrics before raising the limits. See the [pandas scaling guide](https://pandas.pydata.org/pandas-docs/stable/user_guide/scale.html).

# Public release checklist

## Required before publishing

- [ ] Rotate the MongoDB credential exposed in older repository commits. Remove the old credential's access. Removing it from the current tree does not erase Git history.
- [ ] Decide whether to rewrite the public repository history to remove earlier `.env`, user data, PDFs, and compiled files. Coordinate before a force push because it changes commit IDs for every collaborator.
- [ ] Provide the Google Web client ID and register local and production frontend origins in Google Auth Platform. Set the ID in both backend and frontend environments.
- [ ] Publish the privacy page on the final verified domain, review its wording and contact email, and add its URL to Google Auth Platform's consent screen. Complete Google's brand verification if required.
- [ ] Set the final HTTPS frontend and backend URLs. Configure `FRONTEND_ORIGINS` with exact frontend origins and `VITE_API_BASE_URL` with the backend URL.
- [ ] Back up the existing MongoDB database and run `python -m scripts.migrate_legacy` from `backend` if it contains earlier analysis history.
- [ ] If any real accounts live only in `backend/database/local_users.json`, import them with `python -m scripts.import_local_users` after backing up the file.
- [ ] Review the built-in signup, Google sign in, and upload limits for your expected traffic; configure edge protection and monitor failed sign ins, 4xx/5xx responses, memory, and upload time.
- [ ] Confirm MongoDB is reachable, `/health` succeeds, and Vercel and Render are using the intended production environment variables.

## Functional checks

- [ ] Run backend tests and frontend lint/build in a clean install.
- [ ] Test signup, password login, Google login, explicit Google linking, logout, and expired session behavior.
- [ ] Test CSV, XLSX, and XLS uploads, malformed and oversized files, missing-only numeric columns, and a 100,000-row file.
- [ ] Confirm another user cannot read, delete, or export someone else's analysis.
- [ ] Confirm a newly generated PDF reflects the selected analysis and no report files are written to the server.
- [ ] Test mobile layout, keyboard navigation, and reduced motion settings.
- [ ] Check the deployed site with a real Google account and review the production logs.

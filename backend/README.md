# ClipFeedback backend

The API uses Express and PostgreSQL. Video files upload directly from the browser to Cloudflare R2 using short-lived signed URLs. The API issues those URLs and stores video metadata; the optional worker creates a 720p playback proxy, a thumbnail sprite, and an audio waveform.

## Local setup

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL`, R2 credentials, and a random `JWT_SECRET` of at least 32 characters. To generate a secret with Node.js, run:

   ```sh
   node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
   ```

3. Run these SQL files, in order, against the database:
   - `sql/schema.sql`
   - `sql/002_add_users.sql`
   - `sql/003_add_review_workflow.sql`
4. Install dependencies and start the API:

   ```sh
   npm install
   npm run dev
   ```

Set `RUN_WORKER=true` in `.env` to process uploads. Run only one worker instance; multiple API instances should leave this disabled except for one dedicated worker instance.

## Production configuration

Configure these values in the hosting provider's secret/environment settings, not in source control:

- `NODE_ENV=production`
- `DATABASE_URL`
- `JWT_SECRET` (at least 32 characters)
- `CORS_ORIGINS` (comma-separated exact frontend origins; no wildcard)
- `STORAGE_ENDPOINT`, `STORAGE_REGION`, `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY`, and `STORAGE_BUCKET_NAME`
- `MAX_UPLOAD_BYTES` (defaults to 2 GiB)
- `RUN_WORKER=true` on exactly one long-lived worker instance

The API exposes `/health/live` and `/health/ready`. Readiness checks the required database tables/columns and the R2 bucket. Configure the R2 bucket's own CORS policy to allow `PUT` from the deployed frontend origin; API CORS settings do not configure R2.

The legacy `public/test-upload.html` file is not served by the API. It is not the supported upload flow; use the React app.

## Checks

```sh
npm test
npm start
```

In the frontend directory, run `npm run build` to validate the production bundle.

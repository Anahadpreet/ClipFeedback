# Video Review Platform — Backend (Step 1: Upload Flow)

This is a working starter for the presigned-upload + streaming flow.
By the end of setup you'll be able to upload a real video, have it land
directly in Cloudflare R2 (never touching this server), and stream it
back in a browser.

## What's included
- `POST /api/upload/presign` — generates a temporary URL the browser uses to upload directly to R2
- `POST /api/upload/complete` — marks the upload as done in the database
- `GET /api/videos/:id/stream` — returns a signed URL to stream the video
- `public/test-upload.html` — a plain HTML page to test the whole flow without React

## Setup steps

### 1. Cloudflare R2
1. Sign up at cloudflare.com → go to R2 in the dashboard
2. Create a bucket, e.g. `video-review-platform`
3. Go to "Manage R2 API Tokens" → create a token with Object Read & Write
4. Copy the Account ID, Access Key ID, and Secret Access Key

### 2. PostgreSQL (free)
1. Sign up at supabase.com or neon.tech
2. Create a new project/database
3. Copy the connection string (it looks like `postgresql://user:pass@host/db`)
4. Open the SQL editor and run the contents of `sql/schema.sql`

### 3. Configure environment
```bash
cp .env.example .env
```

### 4. Install and run
```bash
npm install
npm run dev
```

You should see:
```
[db] PostgreSQL connected
[server] Listening on http://localhost:4000
```

### 5. Test it
Open `http://localhost:4000/test-upload.html` in your browser, pick a
small video file, and click Upload. Watch the log — you'll see the
presign request, the direct-to-R2 upload, the completion confirmation,
and then the video will play, streamed back from R2.

## Why this proves the core idea
- Your Node server's memory/bandwidth is never used to move the video —
  check your terminal logs during upload, there's no big request hitting
  `/api` other than the tiny presign/complete calls.
- The actual PUT of file bytes goes straight from your browser to R2's
  servers, driven by the presigned URL.

## Next steps (not built yet)
- Step 3: timestamped comments table + UI pins on a scrubber
- Step 4: versioning (multiple uploads per project)
- Swap this test HTML page for a real React frontend

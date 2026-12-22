# ClipFeedback

A video review tool that lets an editor upload a video once and get feedback without anyone downloading or re uploading the file. Reviewers watch the video streamed straight from the cloud, leave comments pinned to the exact second they were watching, and the editor sees those notes and uploads a new version when ready.

## The problem this solves

Normally, sending a video for feedback looks like this. The editor uploads it somewhere, you download it, you write your notes, maybe you send a text with timestamps, then the editor downloads it again to check what you meant. Every round trip moves the entire file even though the actual feedback is just a few sentences.

This app fixes that by keeping the video in one place and letting the feedback move instead. A comment is just a timestamp and some text, so it weighs almost nothing compared to the video itself.

## How it works

1. You create an account and log in.
2. You create a project and upload a video. The upload goes straight from the browser to cloud storage using a temporary signed link, so the video never passes through the app's own server.
3. Anyone you share the project link with can open it, log in, and watch the video streamed directly from storage. Nothing gets downloaded to their computer.
4. While watching, they can pause and type a note. That note gets saved with the exact timestamp and shows up as a small marker on the video's scrubber bar.
5. Clicking a marker jumps the video straight to that moment, so there is no confusion about which part a comment refers to. Comments can also be marked as done once they are handled.
6. When a revised cut gets uploaded, it becomes a new version of the same project. Older versions and their comments stay in place, so nothing gets lost.

## Tech stack

**Frontend:** React, built with Vite

**Backend:** Node.js and Express

**Database:** PostgreSQL, hosted on Supabase

**File storage:** Cloudflare R2, using its S3-compatible API for uploads and playback

**Auth:** Email and password accounts, sessions handled with JSON Web Tokens

## Project structure

```
ClipFeedback/
├── backend/
│   ├── src/
│   │   ├── config/        database and storage client setup
│   │   ├── controllers/   logic for auth, projects, uploads, and comments
│   │   ├── middleware/    checks the login token on protected routes
│   │   ├── routes/        API endpoint definitions
│   │   └── services/      password hashing, JWTs, and the presigned URL logic
│   ├── sql/
│   │   ├── schema.sql
│   │   ├── 002_add_users.sql
│   │   └── 003_add_review_workflow.sql
│   └── server.js
│
└── frontend/
    └── src/
        ├── api/           functions that talk to the backend
        ├── context/       keeps track of who is logged in across the app
        ├── components/    the video player, scrubber, comment list, upload button
        └── pages/         landing page, login, signup, dashboard, and the review page
```

## Running it locally

You will need a free Supabase project for the database and storage.

**Backend**
```
cd backend
cp .env.example .env
```
Set `DATABASE_URL`, the R2 credentials, and a random `JWT_SECRET` of at least 32 characters in `.env`. Set `RUN_WORKER=true` for local video processing. In the database SQL editor, run `sql/schema.sql`, `sql/002_add_users.sql`, and `sql/003_add_review_workflow.sql`, in that order. Then:
```
npm install
npm run dev
```
It should start on `http://localhost:4000` after a successful database connection. For production, also set `NODE_ENV=production` and `CORS_ORIGINS` to the exact frontend origin. Never commit `.env`.

**Frontend**

In a separate terminal:
```
cd frontend
npm install
npm run dev
```
This opens on `http://localhost:5173`. You should land on a landing page first. Sign up for an account, create a project, upload a short test video, and try leaving a comment while it plays.
For a separate production API host, set `VITE_API_BASE_URL` in the frontend build environment to the API's `/api` URL; the default `/api` expects a same-origin reverse proxy.

## What is built and what is not

Working right now: accounts and login, direct-to-R2 uploads, 720p proxy processing, streaming playback, timestamped comments that can be marked done, and versioning between multiple uploads of the same project. A signed-in user who opens a project's share link is added as a reviewer; treat that link as an invitation.

Not built yet: comments do not update live for other viewers, and there is no email invitation, email verification, or password reset flow. Before a public launch, publish privacy/terms and decide how user data and uploaded media are retained and deleted.

## The main idea in one line

Separate the video, which is heavy and only needs to move once per version, from the feedback, which is light and needs to move constantly.
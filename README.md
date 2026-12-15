# IskconTube

A publicly accessible, administrator-controlled curated YouTube video library built with Next.js (App Router), TypeScript, Tailwind CSS v4, shadcn/ui, Firebase Authentication, Cloud Firestore, and the YouTube Data API v3.

**Core invariant:** Only YouTube channels explicitly approved and enabled by the administrator can contribute videos to IskconTube.

## Features
- **Public Library**: Distraction-free homepage, latest videos with channel/category/sort filters, category directory & detail pages, approved channel directory & detail pages, library-only search, cursor-based pagination, and compliant YouTube IFrame Player playback (`/watch/[videoId]`).
- **Admin Dashboard (`/admin`)**:
  - Secure single-admin authentication (`__session` HttpOnly cookie + `ADMIN_UIDS`/`ADMIN_EMAILS`/`admins/{uid}`).
  - Channel resolution (`@handle`, `/channel/`, `/c/`, `/user/`), preview, approval, edit, disable/re-enable, and removal.
  - Resumable historical video import (all public uploads via `uploads` playlist, persisted `nextPageToken`, quota-exhaustion pause/resume).
  - Automatic daily cron sync (`/api/sync/cron` + `vercel.json`) and manual sync triggers.
  - Video moderation (hide/restore, surviving future syncs) and full Category management.
  - Admin-only personal features (Watch Later, Favorites, Personal Playlists, opt-in Viewing History).

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and fill in your Firebase, Admin, YouTube API, and Cron credentials.
3. Run checks and dev server:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run dev
   ```

## Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture, YouTube API quota strategy, policy compliance, and free-tier design.
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) — Firestore collections, composite indexes, and security rules.
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Free-tier deployment guide (Firebase Spark + Vercel Hobby).
- [PROJECT_PROGRESS.md](./PROJECT_PROGRESS.md) — Phased implementation tracker.

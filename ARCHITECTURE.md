# IskconTube — Architecture Documentation

## 1. Overview

**IskconTube** is a publicly accessible, administrator-controlled curated YouTube video library. Its core invariant is strict content control:

> **Only YouTube channels explicitly approved and active in the administrator's database can contribute videos to IskconTube.**

There are no algorithmic recommendations, trending feeds, Shorts feeds, public user registration, or global YouTube searches.

---

## 2. Existing Workspace Inspection

Workspace root: `/Users/nityananda/nextjs`

- The workspace is a multi-project directory containing independent Next.js applications (`iskconkota`, `perf-tracker`, `sundayreg`).
- Node.js `v24.13.0` and npm `11.21.1` are installed locally.
- Existing sibling project (`iskconkota`) uses **Next.js 16 (App Router)**, **React 19**, **TypeScript (strict)**, **Tailwind CSS v4**, **shadcn/ui**, **Lucide icons**, **Firebase (`firebase` + `firebase-admin`)**, **Zod**, and `server-only`.
- **IskconTube** will be scaffolded as a dedicated project at `/Users/nityananda/nextjs/iskcontube` following these modern, verified stack versions.

---

## 3. Technology Stack & Dependency Plan

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | `next` (16.x, App Router) | SSR, RSC, Route Handlers, Image optimization |
| **UI / Styling** | `react` (19.x), `tailwindcss` (v4), `shadcn/ui`, `lucide-react` | Accessible, responsive, minimal neutral UI + Dark/Light/System theme (`next-themes`) |
| **Language** | `typescript` (5.x, strict mode) | End-to-end type safety |
| **Validation** | `zod` | Request/response, env, and form validation |
| **Auth & DB** | `firebase` (Client SDK), `firebase-admin` (Admin SDK) | Admin authentication, session cookies, Firestore persistence |
| **Server Guard** | `server-only` | Prevent server secrets/Admin SDK from leaking into client bundles |
| **External API** | YouTube Data API v3 (REST via `fetch`), YouTube IFrame Player API | Channel resolution, uploads playlist sync, compliant playback |
| **Testing** | `vitest` (unit/integration), `eslint`, `tsc --noEmit` | Automated verification per phase |

---

## 4. Application Module Structure

```text
src/
  app/
    (public)/                 # Publicly accessible routes (no login required)
      layout.tsx              # Public navbar, search bar, theme toggle, footer
      page.tsx                # Homepage: latest videos, categories, approved channels
      latest/page.tsx         # Filterable/sortable latest videos with cursor pagination
      categories/             # Category directory & /categories/[slug]
      channels/               # Approved channel directory & /channels/[id]
      watch/[videoId]/        # Dedicated video player + prev/next + same-channel videos
      search/page.tsx         # Search across approved indexed library only

    admin/
      login/page.tsx          # Admin-only Firebase Auth login
      (protected)/            # Protected by server-side session + admin check
        layout.tsx            # Admin sidebar & navigation
        dashboard/page.tsx    # Real-time Firestore stats, quota & sync status
        channels/page.tsx     # Add, preview, approve, edit, disable, remove, sync channels
        videos/page.tsx       # Moderate (hide/restore), filter, check availability
        categories/page.tsx   # Create, edit, reorder, delete, assign categories
        synchronization/page.tsx # Sync jobs, progress, logs, manual trigger
        personal/page.tsx     # Admin-only Watch Later, Favorites, Playlists, History
        settings/page.tsx     # Admin config, quota overview, sync info

    api/
      health/route.ts         # Health check
      auth/session/route.ts   # Verify ID token -> set/clear HttpOnly session cookie
      admin/                  # All routes enforce verifyAdminSession()
        channels/             # Resolve URL, preview, approve, update, toggle, delete
        videos/               # Moderate (hide/restore), list
        categories/           # CRUD + reorder
        sync/                 # Trigger historical import / incremental sync / resume job
        personal/             # Watch later, favorites, playlists, history
      sync/
        cron/route.ts         # Protected by CRON_SECRET for scheduled sync

  components/
    layout/                   # Header, Footer, ThemeProvider, ThemeToggle
    navigation/               # Public nav, Mobile drawer, Admin sidebar
    videos/                   # VideoCard, VideoGrid, VideoFilters
    channels/                 # ChannelCard, ChannelHeader
    categories/               # CategoryBadge, CategoryFilterBar
    player/                   # YouTubePlayer (IFrame API), WatchControls
    admin/                    # ChannelAddForm, SyncJobTable, ModerationActions
    ui/                       # shadcn/ui primitives

  lib/
    firebase/
      client.ts               # Firebase Web SDK (public config only)
      admin.ts                # Firebase Admin SDK (server-only)
    youtube/
      client.ts               # YouTube Data API v3 REST wrapper + quota tracking
      url-parser.ts           # Parse @handle, /channel/, /c/, /user/ URLs
    auth/
      admin-guard.ts          # Server-side session cookie + admin UID/email verification
    validation/               # Zod schemas
    utils/                    # Formatting, duration parsing (ISO 8601), tokenization

  repositories/               # Direct Firestore data-access layer
  services/                   # Business logic (channel, video, sync, moderation, search, personal)
  types/                      # Shared TypeScript interfaces
```

---

## 5. Authentication & Security Architecture

1. **No Public Registration**: Public visitors browse freely with zero auth.
2. **Admin Login**:
   - Admin signs in on `/admin/login` using Firebase Authentication (Email/Password or Google Sign-In configured for the single admin account).
   - Client obtains a Firebase ID token and POSTs it to `POST /api/auth/session`.
   - Server verifies the ID token via `firebase-admin`, checks that `uid` (or `email`) matches `ADMIN_UIDS` / `ADMIN_EMAIL` (and/or `admins/{uid}` document), and issues an `HttpOnly`, `Secure`, `SameSite=Lax` Firebase session cookie (`__session`).
3. **Server-Side Authorization**:
   - Every `/admin/(protected)/*` Server Component and `/api/admin/*` Route Handler calls `requireAdmin()`, which verifies the session cookie via `adminAuth.verifySessionCookie(cookie, true)` and confirms admin identity.
   - Public visitors cannot read `admins`, `syncJobs`, `syncLogs`, `playlists`, or `userPreferences`.
   - All writes to `channels`, `videos`, `categories`, `syncJobs`, and `syncLogs` occur exclusively via `firebase-admin` on the server.

---

## 6. YouTube Data API v3 & Historical Import Architecture

### Quota Efficiency
- **Daily Quota**: 10,000 units/day (resets midnight PT).
- **Never use `search.list`** (100 units/call) for video discovery or public search.
- **Channel Resolution**: `channels.list` (1 unit) using `forHandle`, `id`, or `forUsername`.
- **Historical Import & Sync**:
  1. Fetch channel's `contentDetails.relatedPlaylists.uploads` (`UU...` playlist ID) via `channels.list` (1 unit).
  2. Paginate `playlistItems.list` (`maxResults=50`, 1 unit/page) to collect video IDs.
  3. Batch up to 50 video IDs per `videos.list` call (`part=snippet,contentDetails,status`, 1 unit/call) to get duration, full description, and `status.embeddable` / `status.privacyStatus`.
  4. Write/upsert videos to Firestore in batches (max 500 ops/batch).

### Resumable & Time-Bounded Execution
- Because Vercel Hobby functions have a strict execution window and large channels may have thousands of videos:
  - Each `syncJobs/{jobId}` persists `nextPageToken`, `pagesProcessed`, `videosProcessed`, `videosImported`, and `status`.
  - A single API invocation processes a bounded number of pages (e.g., up to 10 pages = 500 videos, or stops cleanly before a 40-second time budget) and saves `nextPageToken`.
  - If more pages remain, the job remains `running` (or `paused` on quota exhaustion) and can be resumed automatically by the next trigger or from the Admin UI ("Resume" / auto-continuation loop in the admin client).
  - **Idempotency**: Video documents use `youtubeVideoId` as the Firestore document ID (`videos/{youtubeVideoId}`). Existing `moderationStatus` (`visible` | `hidden`) is **never** overwritten during sync.

---

## 7. Free-Tier Limitations & Mitigations (₹0 Budget)

| Resource | Free-Tier Limit | Architectural Mitigation |
| :--- | :--- | :--- |
| **Firebase Spark — Firestore** | 50k reads/day, 20k writes/day, 20k deletes/day, 1 GiB storage | Cursor pagination (24 items/page); `getCountFromServer()` for dashboard counts; Next.js caching/revalidation on public pages; batch writes; compact documents. |
| **Firebase Spark — Functions** | Scheduled Cloud Functions require Blaze plan | **Do not use Cloud Functions.** Run all backend logic in Next.js Route Handlers on Vercel Hobby. |
| **Vercel Hobby — Cron Jobs** | Max **1 execution per day** (±59 min jitter) | Configure daily Vercel Cron (`0 2 * * *`) to `/api/sync/cron` with `CRON_SECRET`. Document free external schedulers (GitHub Actions / cron-job.org) for 4–6h sync if needed. |
| **Vercel Hobby — Functions** | Max 300s (Fluid Compute), risk of gateway timeout on long HTTP calls | Bound each sync invocation to ≤ 40s per step; persist `nextPageToken` in `syncJobs` for resumable execution. |
| **YouTube Data API v3** | 10,000 units/day | Avoid `search.list`; use `uploads` playlist + batched `videos.list` (50 IDs/unit); track daily quota usage in `quotaUsage/{date}`; pause gracefully on `403 quotaExceeded`. |

---

## 8. YouTube API Terms & Policy Compliance

1. **Data Caching & 30-Day Rule**:
   - YouTube API Developer Policies (III.E) prohibit storing non-authorized public statistics (view counts, like counts, subscriber counts) for > 30 days.
   - **Design decision**: IskconTube does **not** store or display YouTube view counts, like counts, or subscriber counts. It stores only core catalog metadata (`title`, `description`, `thumbnailUrl`, `publishedAt`, `duration`, `embeddable`), and periodically refreshes availability during sync.
2. **Embedded Player Compliance**:
   - Use the official YouTube IFrame Player API (`https://www.youtube.com/iframe_api`).
   - Do not obscure, hide, or modify YouTube player controls, branding, watermarks, or ads.
   - Maintain minimum player dimensions (≥ 200×200 px; responsive 16:9 container).
   - Respect `embeddable === false`: do not force playback; display a clear message with a direct "Watch on YouTube" link.
   - Do not download, re-host, or proxy YouTube video/audio streams.
   - Do not autoplay unrelated videos; previous/next navigation uses IskconTube's own approved library order only.

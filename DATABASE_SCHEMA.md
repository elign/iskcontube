# IskconTube — Firestore Database Schema

## 1. Collections Overview

```text
admins/{uid}
channels/{youtubeChannelId}
videos/{youtubeVideoId}
categories/{categoryId}
syncJobs/{jobId}
syncLogs/{logId}
quotaUsage/{yyyy-mm-dd}
playlists/{playlistId}
userPreferences/{uid}
```

---

## 2. Collection Schemas

### `admins/{uid}`
Stores explicitly authorized administrator accounts.
```typescript
interface AdminDoc {
  uid: string;
  email: string;
  displayName?: string;
  role: "admin";
  createdAt: Timestamp;
}
```

### `channels/{youtubeChannelId}`
Document ID is the canonical YouTube channel ID (e.g., `UC...`), preventing duplicates at the database level.
```typescript
type ChannelImportStatus =
  | "pending"
  | "importing"
  | "completed"
  | "paused"
  | "failed";

interface ChannelDoc {
  youtubeChannelId: string;
  name: string;
  description: string;
  thumbnailUrl?: string;
  channelUrl: string;
  uploadsPlaylistId: string;        // Canonical UU... playlist ID
  categoryIds: string[];
  isActive: boolean;                // False = immediately excluded from public queries
  importStatus: ChannelImportStatus;
  videoCountIndexed: number;        // Maintained count of indexed videos
  lastSyncedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `videos/{youtubeVideoId}`
Document ID is the canonical YouTube video ID (e.g., `dQw4w9WgXcQ`), ensuring idempotent imports and zero duplicates.
```typescript
type ModerationStatus = "visible" | "hidden";
type AvailabilityStatus = "available" | "unavailable" | "private" | "deleted";

interface VideoDoc {
  youtubeVideoId: string;
  channelId: string;                // References channels/{youtubeChannelId}
  channelName: string;              // Denormalized for display & search
  channelActive: boolean;           // Denormalized from channel.isActive for O(1) public filtering
  categoryIds: string[];            // Denormalized from channel.categoryIds for category queries
  title: string;
  titleLower: string;               // Lowercase title for sorting/prefix matching
  description: string;
  thumbnailUrl?: string;
  publishedAt: Timestamp;
  duration?: string;                // ISO 8601 duration (e.g., "PT15M33S")
  durationSeconds?: number;         // Parsed seconds for display/filtering
  embeddable: boolean;              // From YouTube videos.list status.embeddable
  moderationStatus: ModerationStatus;
  availabilityStatus: AvailabilityStatus;
  searchTokens: string[];           // Normalized lowercase tokens (title + channel + categories)
  lastCheckedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

**Public Visibility Rule**:
A video is publicly visible **if and only if**:
- `channelActive === true`
- `moderationStatus === "visible"`
- `availabilityStatus === "available"`

**Channel Toggle Trade-off**:
- Firestore `in` queries are capped at 30 items, which breaks if >30 channels are active.
- Storing `channelActive` and `categoryIds` on `videos` allows single-query cursor pagination across all approved channels and categories.
- When an admin disables or re-enables a channel, a batched server job updates `channelActive` on that channel's videos in chunks of 500 writes. Server-side queries also cross-check active channel IDs as defense-in-depth.

### `categories/{categoryId}`
```typescript
interface CategoryDoc {
  id: string;
  name: string;
  slug: string;                     // Unique URL-friendly slug
  description?: string;
  order: number;                    // Display sort order
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `syncJobs/{jobId}`
Tracks historical imports and incremental/manual sync jobs for resumability.
```typescript
type SyncJobType = "historical_import" | "incremental_sync" | "availability_check";
type SyncJobStatus = "pending" | "running" | "paused" | "completed" | "failed";

interface SyncJobDoc {
  id: string;
  channelId: string;
  channelName: string;
  jobType: SyncJobType;
  status: SyncJobStatus;
  nextPageToken?: string | null;
  pagesProcessed: number;
  videosProcessed: number;
  videosImported: number;
  videosUpdated: number;
  startedAt: Timestamp;
  updatedAt: Timestamp;
  completedAt?: Timestamp;
  errorMessage?: string;
}
```

### `syncLogs/{logId}`
Audit trail of sync runs (manual & scheduled).
```typescript
interface SyncLogDoc {
  id: string;
  jobId?: string;
  channelId?: string;
  trigger: "manual" | "cron";
  status: "success" | "partial" | "failed";
  videosAdded: number;
  videosUpdated: number;
  videosMarkedUnavailable: number;
  quotaUsed: number;
  message?: string;
  createdAt: Timestamp;
}
```

### `quotaUsage/{yyyy-mm-dd}`
Tracks estimated YouTube Data API v3 units consumed per PT day.
```typescript
interface QuotaUsageDoc {
  date: string;                     // YYYY-MM-DD (America/Los_Angeles)
  unitsUsed: number;
  channelsCalls: number;
  playlistItemsCalls: number;
  videosCalls: number;
  updatedAt: Timestamp;
}
```

### `playlists/{playlistId}` (Admin Personal)
```typescript
interface PersonalPlaylistDoc {
  id: string;
  ownerUid: string;
  name: string;
  description?: string;
  videoIds: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `userPreferences/{uid}` (Admin Personal)
```typescript
interface UserPreferencesDoc {
  uid: string;
  watchLaterIds: string[];
  favoriteIds: string[];
  historyEnabled: boolean;
  history: Array<{
    videoId: string;
    watchedAt: Timestamp;
  }>;
  updatedAt: Timestamp;
}
```

---

## 3. Required Firestore Composite Indexes

1. **Public Latest Videos**:
   `videos`: `channelActive (ASC)`, `moderationStatus (ASC)`, `availabilityStatus (ASC)`, `publishedAt (DESC)`
2. **Public Category Videos**:
   `videos`: `channelActive (ASC)`, `moderationStatus (ASC)`, `availabilityStatus (ASC)`, `categoryIds (ARRAY)`, `publishedAt (DESC)`
3. **Public Channel Videos**:
   `videos`: `channelId (ASC)`, `channelActive (ASC)`, `moderationStatus (ASC)`, `availabilityStatus (ASC)`, `publishedAt (DESC)`
4. **Public Search**:
   `videos`: `channelActive (ASC)`, `moderationStatus (ASC)`, `availabilityStatus (ASC)`, `searchTokens (ARRAY)`, `publishedAt (DESC)`
5. **Admin Channel Videos**:
   `videos`: `channelId (ASC)`, `publishedAt (DESC)`
6. **Sync Jobs by Channel & Status**:
   `syncJobs`: `channelId (ASC)`, `status (ASC)`, `updatedAt (DESC)`

---

## 4. Firestore Security Rules Strategy

Because all public reads can be served through Next.js Server Components/Route Handlers (using `firebase-admin`) **or** direct client reads if needed, the strictest zero-risk posture is:
- **Default deny** on all collections for client writes (`allow write: if false;`).
- **Private collections** (`admins`, `syncJobs`, `syncLogs`, `quotaUsage`, `playlists`, `userPreferences`): `allow read, write: if false;` on client SDK (accessed strictly via `firebase-admin` on authenticated admin API routes/Server Components).
- **Public collections** (`channels`, `videos`, `categories`):
  - `channels`: `allow read: if resource.data.isActive == true;`
  - `videos`: `allow read: if resource.data.channelActive == true && resource.data.moderationStatus == "visible" && resource.data.availabilityStatus == "available";`
  - `categories`: `allow read: if resource.data.isActive == true;`
  - All writes: `allow write: if false;` (server-only via `firebase-admin`).

# IskconTube — Zero-Cost Deployment Guide

This guide covers deploying **IskconTube** on **Firebase Spark (Free)** + **Vercel Hobby (Free)** + **YouTube Data API v3 (Free Quota)**.

---

## 1. Firebase Setup (Spark Plan — ₹0)

1. Go to [Firebase Console](https://console.firebase.google.com/) and open your `iskcontube` project.
2. **Authentication**:
   - Enable **Email/Password** and/or **Google** sign-in provider.
   - Create your single administrator account (or sign in once via Google) and note its UID and Email.
   - Do **not** enable public registration UI.
3. **Cloud Firestore**:
   - Create the default Firestore database in **Production mode**.
   - Deploy security rules and composite indexes using Firebase CLI:
     ```bash
     firebase deploy --only firestore:rules,firestore:indexes --project iskcontube
     ```
   - Rules file: [`firestore.rules`](./firestore.rules)
   - Indexes file: [`firestore.indexes.json`](./firestore.indexes.json)
4. **Service Account (Admin SDK)**:
   - In Firebase Console → **Project Settings → Service accounts**, click **Generate new private key**.
   - Copy `project_id`, `client_email`, and `private_key` for server environment variables.

---

## 2. YouTube Data API v3 Setup (Free Tier — ₹0)

1. Open [Google Cloud Console](https://console.cloud.google.com/) for your project.
2. Enable **YouTube Data API v3**.
3. Create an **API Key** under **APIs & Services → Credentials**.
4. Restrict the key to **YouTube Data API v3** (and never expose it in `NEXT_PUBLIC_*` variables).

---

## 3. Vercel Deployment (Hobby Plan — ₹0)

1. Push `/Users/nityananda/nextjs/iskcontube` to a GitHub repository.
2. Import the repository into [Vercel](https://vercel.com/) on the **Hobby** plan.
3. Add the following **Environment Variables** in Vercel Project Settings:
   - `NEXT_PUBLIC_APP_URL` (your `https://...vercel.app` URL)
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `FIREBASE_ADMIN_PROJECT_ID`
   - `FIREBASE_ADMIN_CLIENT_EMAIL`
   - `FIREBASE_ADMIN_PRIVATE_KEY` (keep `\n` newlines)
   - `ADMIN_UIDS` and/or `ADMIN_EMAILS`
   - `YOUTUBE_API_KEY`
   - `CRON_SECRET` (generate a strong random 32+ char string)
4. Deploy!

---

## 4. Scheduled Synchronization Options (₹0)

- **Built-in Vercel Hobby Cron**: [`vercel.json`](./vercel.json) runs `/api/sync/cron` once daily at `02:00 UTC` (`0 2 * * *`), which is the maximum frequency supported on Vercel Hobby. Vercel automatically sends `Authorization: Bearer <CRON_SECRET>`.
- **Optional Higher-Frequency Free Scheduler**: If you want automatic syncs every 4–6 hours without upgrading to Vercel Pro, create a free GitHub Actions scheduled workflow (or cron-job.org job) that sends:
  ```bash
  curl -X POST https://your-app.vercel.app/api/sync/cron \
    -H "Authorization: Bearer $CRON_SECRET"
  ```

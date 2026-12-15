<p align="center">
  <img src="docs/images/icon.png" alt="ReceiptSnap Icon" width="96" />
</p>

<h1 align="center">ReceiptSnap</h1>

<p align="center">
  <img src="docs/images/feature-graphic.png" alt="ReceiptSnap Feature Banner" width="760" />
</p>

## Description

**ReceiptSnap** is an offline-first mobile expense tracker and AI receipt scanner. Users can snap or pick a receipt photo to automatically extract the merchant, total amount, category, date, and line-item notes, while keeping local-first reliability on the device and optional cloud backup in PostgreSQL.

---

## Architecture Flow

```mermaid
flowchart TD
    U["Android App (Expo / React Native)"] -->|Local Persistence & Photos| L["AsyncStorage + Document Storage"]
    U -->|HTTPS REST + Bearer JWT| API["Fastify v5 API (Render Singapore)"]
    API -->|JWT Refresh Rotation & Auth| SEC["SecureStore on Device"]
    API -->|Rate Limit & Quota Check| DB["Neon Serverless PostgreSQL (Singapore)"]
    API -->|AI OCR Request| AI["Google Gemini 3.5 Flash-Lite (Vercel AI SDK)"]
    DB -->|Keyset Pagination & Aggregations| API
```

---

## Tech Stack

- **Frontend (`fe/`):** React Native, Expo SDK, TypeScript, Zustand, TanStack Query, AsyncStorage
- **Backend (`be/`):** Node.js, Fastify, TypeScript, Drizzle ORM
- **AI:** Vercel AI SDK (`gemini-3.5-flash-lite`)
- **Infra:** Neon Serverless PostgreSQL (Singapore), Render (Singapore), Expo EAS Build, Cloudflare

---

## Features & Screenshots

- **AI Receipt Scanning:** Capture from camera or pick from gallery to auto-fill merchant, amount, category, date, and notes.
- **Offline-First Expense Tracking:** Instant local saves, search/filter by category, and summary totals even without internet.
- **Just-in-Time Cloud Auth & Account Control:** Sign up / sign in seamlessly when tapping AI Scan or from Settings, plus Sign Out and in-app Delete Account.
- **Biometric App Lock:** Optional fingerprint / Face ID protection stored alongside encrypted JWT & optional BYOK credentials in `SecureStore`.
- **Resilient Backend Sync:** Idempotent expense writes (`clientMutationId`), keyset cursor pagination, daily AI scan quotas, and automatic JWT refresh rotation.

| Expenses Home | Add & Scan Receipt | Settings & Security |
| :---: | :---: | :---: |
| <img src="docs/images/screenshot-expenses.jpg" width="240" alt="Expenses Screen" /> | <img src="docs/images/screenshot-add.jpg" width="240" alt="Add Expense Screen" /> | <img src="docs/images/screenshot-settings.jpg" width="240" alt="Settings Screen" /> |

---

## Frontend Env (`fe/.env`)

```env
EXPO_PUBLIC_API_URL=
EXPO_PUBLIC_GEMINI_API_KEY=
```

## Frontend Start (`fe/`)

```bash
cd fe
npm install
cp .env.example .env
npx expo start -c
```

---

## Backend Env (`be/.env`)

```env
PORT=4000
NODE_ENV=development
JWT_SECRET=
CORS_ORIGIN=*
DATABASE_URL=
GOOGLE_GENERATIVE_AI_API_KEY=
AI_DAILY_SCAN_LIMIT=25
```

## Backend Start (`be/`)

```bash
cd be
npm install
cp .env.example .env
npm run db:migrate
npm run dev
```

*(Server starts on `http://localhost:4000`, Swagger UI at `/docs`.)*

---

## Android Download (QR Code)

<p align="center">
  <img src="docs/images/apk-qr.png" alt="Download ReceiptSnap APK QR Code" width="200" />
</p>

**Download Link:** https://expo.dev/accounts/sayanmaitys-team/projects/receipt-snap/builds/51541c26-181c-45bc-9f8e-ecfb1e29cab6

### Steps to Install on Android
1. Scan the QR code above with your Android camera (or open the download link on your phone).
2. Tap **Install** / **Download APK** on the Expo build page.
3. If Android prompts *"Install unknown apps"*, enable permission for your browser once and tap **Install**.
4. Open **ReceiptSnap**—log expenses offline right away or tap **Auto-Fill with AI** / **Settings → Cloud Account** to sign up and scan receipts.

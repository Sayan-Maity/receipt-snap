# ReceiptSnap (Full-Stack Mobile + Fastify API)

Offline-first **React Native (Expo)** expense & AI receipt scanner paired with a scalable **Fastify v5 + TypeScript + PostgreSQL (Drizzle ORM)** backend built to support Mobile, Web, and future Desktop clients.

## Live Cloud Deployment

- **Backend API (Render — Singapore):** `https://receipt-snap-api.onrender.com`
- **Health / DB Readiness:** `https://receipt-snap-api.onrender.com/healthz` · `https://receipt-snap-api.onrender.com/readyz`
- **Interactive Swagger Docs:** `https://receipt-snap-api.onrender.com/docs`
- **Privacy Policy (Play Store):** `https://receipt-snap-api.onrender.com/privacy`
- **Database:** Neon Serverless PostgreSQL (`aws-ap-southeast-1`, Singapore)
- **Android APK (EAS Preview Build):** https://expo.dev/accounts/sayanmaitys-team/projects/receipt-snap/builds/51541c26-181c-45bc-9f8e-ecfb1e29cab6

> Note: The API runs on Render's free tier, so the first request after 15 minutes of inactivity may take ~30–50 seconds to cold-start.

---

## Monorepo Structure

```text
receipt-snap/
├── fe/                  # Expo / React Native mobile app (Android, iOS, Web)
├── be/                  # Fastify v5 API + Drizzle ORM Postgres schema & migrations
│   ├── drizzle/         # Generated SQL migrations (0000_thick_inertia.sql)
│   └── Dockerfile       # Container build for Railway / Fly.io / self-hosting
├── render.yaml          # One-click Render.com Blueprint for be/
└── .gitignore           # Excludes all .env, node_modules, dist, .expo
```

---

## Architecture & 1M-User Scalability Design

| Layer | Choice | Why & Tradeoffs |
| :--- | :--- | :--- |
| **Mobile (`fe/`)** | Expo SDK + Expo Router + SQLite + Zustand + TanStack Query + SecureStore | Offline-first SQLite writes feel instant; React Query caches server responses (`staleTime: 60s`) and pauses background refetches via `AppState`. Single-flight refresh lock in `fe/src/services/apiClient.ts` prevents parallel `401`s from triggering token-reuse revocation. |
| **API (`be/`)** | Fastify v5 + TypeScript + `fastify-type-provider-zod` | Radix-tree routing and Zod schema validation/serialization; stateless 15-min JWT access tokens verify in memory with zero DB lookup on hot routes. |
| **Database** | PostgreSQL + Drizzle ORM | Relational financial integrity (`users → expenses`, `refresh_tokens`, `ai_scan_usage`), exact integer `amount_cents` (`BIGINT`), composite index `(user_id, date, id)` for `O(1)` keyset cursor pagination, `(user_id, client_mutation_id)` unique constraint for idempotent offline retries, and SQL `SUM`/`COUNT` summary queries. |
| **AI Scanner** | Vercel AI SDK + `@ai-sdk/google` (`gemini-3.5-flash-lite`) | Proxied through `POST /api/v1/ai/scan-receipt` so `GOOGLE_GENERATIVE_AI_API_KEY` stays off mobile APKs, protected by per-IP rate limits + atomic `ON CONFLICT DO UPDATE` daily quotas (`ai_scan_usage`) + `15s` abort timeouts. Includes optional BYOK `SecureStore` fallback when signed out. |
| **Receipt Photos** | S3 / Cloudflare R2 Presigned PUT (`POST /api/v1/uploads/presign`) | Images upload directly from phone to object storage—zero Node.js heap/bandwidth bottleneck. |

---

## 1. Local Development Setup

> **Note:** `be/` loads `be/.env` and `fe/` loads `fe/.env`. A `.env` file in the repo root is not used.

### Backend (`be/`)

```bash
cd be
npm install
cp .env.example .env
```

Edit `be/.env`:
- `GOOGLE_GENERATIVE_AI_API_KEY=` *(your Google AI Studio key)*
- `DATABASE_URL=` *(leave blank for instant `InMemoryStore` mode, or paste a Postgres URL)*

Start the server:
```bash
npm run dev      # http://0.0.0.0:4000 (Swagger docs at http://localhost:4000/docs)
npm test         # Vitest + Fastify app.inject() integration suite
```

### Frontend (`fe/`)

```bash
cd fe
npm install
cp .env.example .env
```

Set `EXPO_PUBLIC_API_URL` in `fe/.env`:
- **Physical Android phone on same Wi-Fi:** `http://<YOUR_MAC_OR_PC_LAN_IP>:4000`
- **Android Emulator:** `http://10.0.2.2:4000`
- **iOS Simulator / Web:** `http://localhost:4000`

Start Expo:
```bash
npx expo start -c
npm test
```

---

## 2. Database Setup (Neon Free PostgreSQL)

1. Go to [neon.tech](https://neon.tech) and create a free project (`receipt-snap`).
2. Copy the **Connection String** (`postgresql://...sslmode=require`).
3. Put it into `be/.env` as `DATABASE_URL=...`, then push the schema / run migrations from `be/`:

```bash
cd be
# Option A: Push Drizzle schema directly
npm run db:push

# Option B: Apply versioned SQL migrations in be/drizzle/
npm run db:migrate
```

Verify locally with `npm run dev` and open `http://localhost:4000/healthz` — it should now show `"mode": "postgres"`, and `/readyz` should return `{"ready": true}`.

---

## 3. Host the Backend (`be/`) on Render (Free Tier)

This repo includes [`render.yaml`](render.yaml) for a 1-click Render Blueprint setup, plus [`be/Dockerfile`](be/Dockerfile) if you prefer Railway/Fly.io.

### Option A: Render Blueprint (Recommended)
1. In the [Render Dashboard](https://dashboard.render.com), click **New + → Blueprint** and select `Sayan-Maity/receipt-snap`.
2. Render automatically reads `render.yaml` (`rootDir: be`, build `npm install --include=dev && npm run build`, start `npm start`, health check `/healthz`) and auto-generates `JWT_SECRET`.
3. When prompted for secrets, paste:
   - `DATABASE_URL` → your Neon Postgres connection string
   - `GOOGLE_GENERATIVE_AI_API_KEY` → your Gemini API key
4. Deploy and copy your live backend URL (e.g. `https://receipt-snap-api.onrender.com`).

### Verify Live Deployment
- Health: `https://<your-api-domain>/healthz` → `{"status":"ok","mode":"postgres"}`
- DB check: `https://<your-api-domain>/readyz` → `{"ready":true}`
- Swagger UI: `https://<your-api-domain>/docs`

*(Note: Free Render instances sleep after ~15 minutes of inactivity, so the first request after idle takes ~30–50 seconds to cold-start.)*

---

## 4. Connect Mobile App (`fe/`) & Build Production APK

1. Point `fe/.env` (and/or EAS environment variables) to your live backend URL:
   ```env
   EXPO_PUBLIC_API_URL=https://<your-api-domain>
   ```
   *(Do **not** set `EXPO_PUBLIC_GEMINI_API_KEY` in production builds—signed-in users scan receipts via `/api/v1/ai/scan-receipt` on your backend.)*

2. Set the EAS environment variable for preview/production builds, or update `fe/.env` locally before running EAS CLI:
   ```bash
   cd fe
   npx eas-cli env:create --name EXPO_PUBLIC_API_URL --value https://<your-api-domain> --environment preview --visibility plaintext
   ```

3. Build the installable Android APK:
   ```bash
   cd fe
   npx eas-cli build --platform android --profile preview
   ```

4. Scan the QR code / open the EAS build link on Android, open **Settings → Cloud Backend (Fastify API)**, **Sign Up**, and scan a receipt.

---

## API Overview (`/docs` for full interactive OpenAPI schema)

- `GET /` — Service summary & endpoint discovery
- `GET /healthz` — Service status & active storage mode (`postgres` | `memory`)
- `GET /readyz` — Database ping readiness probe
- `POST /api/v1/auth/signup` | `login` | `refresh` | `logout` — JWT + SHA-256 refresh token rotation
- `GET /api/v1/expenses` — Keyset cursor-paginated list (`?cursor=&limit=`)
- `GET /api/v1/expenses/summary` — SQL `SUM`/`COUNT` totals & category breakdown
- `POST /api/v1/expenses` — Idempotent create (`clientMutationId`)
- `PATCH /api/v1/expenses/:id` | `DELETE /api/v1/expenses/:id` — Partial update & soft delete
- `POST /api/v1/ai/scan-receipt` — Rate- & quota-limited receipt OCR via Gemini 3.5 Flash-Lite
- `POST /api/v1/uploads/presign` — Presigned S3 / Cloudflare R2 receipt upload URL

# ReceiptSnap (Full-Stack Mobile + Fastify API)

Offline-first React Native (Expo) expense & receipt tracker paired with a scalable **Fastify + TypeScript + PostgreSQL (Drizzle)** backend designed for Mobile, Web, and Desktop clients.

## Structure
- `fe/` — Expo React Native app (Expo Router, Zustand, TanStack Query, SecureStore, Biometrics, Vercel AI SDK fallback)
- `be/` — Fastify API server (JWT rotation + reuse detection, Zod validation, Swagger `/docs`, keyset cursor pagination, idempotent writes, presigned S3/R2 uploads, rate-limited Gemini AI receipt proxy)

## Quick Start

### Backend (`be/`)
```bash
cd be
npm install
cp .env.example .env
npm run dev       # runs on http://localhost:4000 (Swagger at /docs)
npm test          # Vitest + Fastify app.inject() integration tests
```

### Frontend (`fe/`)
```bash
cd fe
npm install
cp .env.example .env
npx expo start
npm test          # Jest + @testing-library/react-native
```

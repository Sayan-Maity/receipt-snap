# ReceiptSnap

Offline-first React Native (Expo) expense and receipt logger with optional AI receipt scanning via the Vercel AI SDK (`gemini-3.5-flash-lite`) and biometric app lock.

## Features
- **Expenses Feed:** Category filters, debounced search, live totals, and an optimized `FlatList` (`React.memo`, `getItemLayout`).
- **Full CRUD + Receipt Photos:** Add, edit, view, and delete expenses with camera/gallery photo attachments (`expo-image-picker`, `expo-image`).
- **AI Receipt Auto-Fill:** Structured JSON extraction (`title`, `amount`, `category`, `date`, `notes`) using `ai` + `@ai-sdk/google` + `zod`.
- **Local Persistence & Security:** Expenses persisted via Zustand + `AsyncStorage`; API key stored in `expo-secure-store` (or `.env`); optional biometric lock (`expo-local-authentication`) with `AppState` background auto-lock.
- **Tested:** Jest + `@testing-library/react-native` suite (`npm test`).

## Setup

```bash
npm install
cp .env.example .env
# Add your Google AI Studio key in .env (optional; can also be set in Settings)
npx expo start
```

## Scripts
- `npm start` — Start Expo dev server
- `npm test` — Run Jest unit & component tests
- `npx tsc --noEmit` — TypeScript check
- `eas build -p android --profile preview` — Build installable Android `.apk`

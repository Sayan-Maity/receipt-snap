import {
  ArrowDownToLine,
  Camera,
  Database,
  ExternalLink,
  Fingerprint,
  Server,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
} from "lucide-react";

function GitHubIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

const APK_BUILD_URL =
  "https://expo.dev/accounts/sayanmaitys-team/projects/receipt-snap/builds/51541c26-181c-45bc-9f8e-ecfb1e29cab6";
const GITHUB_URL = "https://github.com/Sayan-Maity/receipt-snap";
const API_DOCS_URL = "https://receipt-snap-api.onrender.com/docs";
const PRIVACY_URL = "https://receipt-snap-api.onrender.com/privacy";

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI Receipt OCR",
    description:
      "Snap or upload a receipt photo to extract merchant, total amount, category, date, and item notes via Gemini 3.5 Flash-Lite.",
  },
  {
    icon: WifiOff,
    title: "Offline-First Speed",
    description:
      "Expenses save locally first in AsyncStorage with on-device receipt photo persistence, so tracking works anywhere without signal.",
  },
  {
    icon: Fingerprint,
    title: "Biometrics & Keystore",
    description:
      "Optional fingerprint / Face ID app lock paired with encrypted SecureStore tokens, JWT rotation, and one-tap account deletion.",
  },
  {
    icon: Database,
    title: "Scalable Cloud Sync",
    description:
      "Backed by Fastify v5 and Neon Serverless PostgreSQL in Singapore with keyset pagination, idempotent writes, and daily AI quotas.",
  },
] as const;

const SCREENSHOTS = [
  {
    src: "/images/screenshot-expenses.jpg",
    title: "Expenses Dashboard",
    caption: "Category filters, live totals, and instant search across logged receipts.",
  },
  {
    src: "/images/screenshot-add.jpg",
    title: "Add & AI Scan",
    caption: "Attach from camera or gallery and auto-fill every expense field in seconds.",
  },
  {
    src: "/images/screenshot-settings.jpg",
    title: "Account & Security",
    caption: "Cloud sign-in, in-app account deletion, BYOK fallback, and biometric lock.",
  },
] as const;

const INSTALL_STEPS = [
  "Scan the QR code on Android or tap Download APK below.",
  "Tap Install / Download APK on the Expo build page.",
  'Allow "Install unknown apps" for your browser if prompted once.',
  "Open ReceiptSnap — log offline immediately or tap Auto-Fill with AI to sign up.",
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <img
              src="/images/icon.png"
              alt="ReceiptSnap icon"
              width={34}
              height={34}
              className="rounded-lg border border-slate-200"
            />
            <span className="text-lg font-bold tracking-tight text-slate-950">
              ReceiptSnap
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-slate-950">
              Features
            </a>
            <a href="#screenshots" className="transition hover:text-slate-950">
              Screenshots
            </a>
            <a href="#architecture" className="transition hover:text-slate-950">
              Architecture
            </a>
            <a href="#download" className="transition hover:text-slate-950">
              Download
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
            >
              <GitHubIcon className="h-4 w-4" />
              GitHub
            </a>
            <a
              href="#download"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a6ff8] px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <ArrowDownToLine className="h-4 w-4" />
              Get Android APK
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-semibold text-[#0a6ff8]">
                <Camera className="h-3.5 w-3.5" />
                Offline-First · AI Receipt OCR
              </div>

              <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl sm:leading-[1.1]">
                Snap a receipt. Track every expense automatically.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
                ReceiptSnap pairs instant on-device expense tracking with Gemini
                AI receipt scanning and a Fastify + Neon PostgreSQL backend.
                Built for speed offline, protected by biometrics, and ready for
                cloud sync.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <a
                  href="#download"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0a6ff8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Smartphone className="h-4 w-4" />
                  Download Android APK
                </a>
                <a
                  href={API_DOCS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <Server className="h-4 w-4 text-[#0a6ff8]" />
                  Live API Docs
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                </a>
              </div>

              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Zero client API key leakage
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Database className="h-4 w-4 text-[#0a6ff8]" />
                  Neon Postgres · Render Singapore
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2">
                <img
                  src="/images/feature-graphic.png"
                  alt="ReceiptSnap AI Receipt Scanner and Expense Tracker"
                  className="w-full rounded-xl object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section
          id="features"
          className="border-y border-slate-200/80 bg-white py-16"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Built for speed on mobile and scale in the cloud
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                Every design choice balances instant offline UX with clean,
                rate-limited backend security.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200 bg-[#f8fafc] p-6"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#0a6ff8]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-slate-950">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Screenshots */}
        <section id="screenshots" className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Inside the Android App
            </h2>
            <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
              Clean mobile screens captured directly from the release APK.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {SCREENSHOTS.map((shot) => (
              <div
                key={shot.title}
                className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center"
              >
                <div className="overflow-hidden rounded-[24px] border-4 border-slate-900 bg-slate-900">
                  <img
                    src={shot.src}
                    alt={shot.title}
                    className="h-[440px] w-auto object-cover"
                  />
                </div>
                <h3 className="mt-5 text-base font-semibold text-slate-950">
                  {shot.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600">{shot.caption}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture */}
        <section
          id="architecture"
          className="border-y border-slate-200/80 bg-white py-16"
        >
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                System Architecture
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 sm:text-base">
                Co-located Render API + Neon Postgres in Singapore, Vercel AI
                SDK for OCR, and local-first device storage.
              </p>
            </div>

            <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-[#f8fafc] p-3">
              <img
                src="/images/architecture.png"
                alt="ReceiptSnap system architecture diagram"
                className="w-full rounded-xl"
              />
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-xs font-medium text-slate-600">
              <span className="rounded-full border border-slate-200 bg-[#f8fafc] px-3.5 py-1.5">
                React Native · Expo SDK
              </span>
              <span className="rounded-full border border-slate-200 bg-[#f8fafc] px-3.5 py-1.5">
                Fastify v5 · Drizzle ORM
              </span>
              <span className="rounded-full border border-slate-200 bg-[#f8fafc] px-3.5 py-1.5">
                Gemini 3.5 Flash-Lite
              </span>
              <span className="rounded-full border border-slate-200 bg-[#f8fafc] px-3.5 py-1.5">
                Neon PostgreSQL (Singapore)
              </span>
            </div>
          </div>
        </section>

        {/* Download / QR */}
        <section id="download" className="mx-auto max-w-5xl px-5 py-16 sm:px-8">
          <div className="grid items-center gap-8 rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 md:grid-cols-12">
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-[#f8fafc] p-6 md:col-span-5">
              <img
                src="/images/apk-qr.png"
                alt="QR code to download ReceiptSnap Android APK"
                width={196}
                height={196}
                className="rounded-xl border border-slate-200 bg-white p-2"
              />
              <span className="mt-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Scan on Android
              </span>
            </div>

            <div className="md:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#0a6ff8]">
                Android Preview Release · Google Play Closed Beta Coming Soon
              </span>
              <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                Try ReceiptSnap on Android
              </h2>
              <ol className="mt-4 space-y-2.5 text-sm text-slate-600">
                {INSTALL_STEPS.map((step, index) => (
                  <li key={step} className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-[#0a6ff8]">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={APK_BUILD_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0a6ff8] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <ArrowDownToLine className="h-4 w-4" />
                  Download APK
                </a>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  <GitHubIcon className="h-4 w-4" />
                  Source Code
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-slate-500 sm:flex-row sm:px-8">
          <div className="flex items-center gap-2">
            <img
              src="/images/icon.png"
              alt="ReceiptSnap"
              width={22}
              height={22}
              className="rounded-md"
            />
            <span>ReceiptSnap · Built by Sayan Maity</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-slate-900"
            >
              GitHub
            </a>
            <a
              href={API_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-slate-900"
            >
              Swagger API
            </a>
            <a
              href={PRIVACY_URL}
              target="_blank"
              rel="noreferrer"
              className="transition hover:text-slate-900"
            >
              Privacy &amp; Data Deletion
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

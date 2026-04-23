# Flaree

Flaree is a full-stack dating platform built with Next.js 16, React 19, MongoDB, and Firebase Authentication. It includes profile onboarding, discovery/swiping, matching, messaging, notifications, moderation tooling, and AI-assisted conversation features.

## Documentation Map
- Client documentation: `client/README.md`
- Server documentation: `server/README.md`
- Full functional guide: `COMPLETE_FUNCTIONAL_GUIDE.md`

## Tech Stack
- Next.js 16 (App Router + Route Handlers)
- React 19 + TypeScript
- Tailwind CSS v4
- MongoDB + Mongoose
- Firebase Auth
- Framer Motion, Recharts, Lottie

## Quick Start
### 1) Install dependencies
```bash
npm install
```

### 2) Configure environment
Create `.env.local` in the project root and set:

```bash
# Firebase (client)
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=

# Storage (client)
NEXT_PUBLIC_IMGBB_API_KEY=

# Database + auth (server)
MONGODB_URI=
JWT_SECRET=

# Optional AI providers
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
GEMINI_API_KEY=
GROK_API_KEY=
GEMINI_MODEL=
```

### 3) Run development server
```bash
npm run dev
```

App URL: `http://localhost:3000`

## Scripts
```bash
npm run dev    # Start local dev server
npm run lint   # Run ESLint
npm run build  # Build production bundle
npm run start  # Run production server
```

## Project Structure (High-Level)
```text
app/          # Pages, layouts, API route handlers
components/   # Reusable UI components
context/      # React context providers
hooks/        # Custom hooks
lib/          # Utilities and integrations
models/       # Mongoose schemas
client/       # Client documentation
server/       # Server documentation
```

## Notes
- This repository uses a single Next.js application for both client and server concerns.
- API routes are available under `/api/*`.
- Review `client/README.md` and `server/README.md` for detailed implementation and operations guidance.

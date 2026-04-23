# Flaree Client Documentation

## Overview
The Flaree client is a Next.js App Router frontend for a Tinder-style dating platform. It handles onboarding, profile discovery, matching, messaging UI, profile management, AI-assisted suggestions, and admin dashboards.

The UI is optimized for both desktop and mobile, with route groups for authentication and protected app experiences.

## Technology Stack
- Next.js 16 (App Router)
- React 19
- TypeScript
- Tailwind CSS v4
- Framer Motion (swipe and transition animations)
- Firebase Web SDK (client-side authentication)
- Lottie React (animated states)
- Recharts (admin analytics)
- React Hot Toast and SweetAlert2 (feedback/modals)

## Client Route Map
### Public and auth routes
- `/` - Discover/swipe experience
- `/(auth)/login` - Login screen
- `/(auth)/signup` - Signup and onboarding
- `/faq` - Help and FAQ
- `/privacy` - Privacy page

### Main user routes
- `/chat` - Conversation list
- `/main/chat/[id]` - Conversation detail
- `/main/matches` - Match list
- `/main/likes` - Users who liked you
- `/profile` - Profile view/edit
- `/ai-help` - AI support tools

### Admin routes
- `/admin/dashboard` - KPI overview
- `/admin/users` - User moderation
- `/admin/reports` - Report management
- `/admin/support` - Support queue
- `/admin/settings` - Admin settings

## Frontend Architecture
### Key folders
- `app/` - App Router pages, layouts, and route handlers
- `components/` - Reusable UI building blocks (`Sidebar`, `SwipeCard`, etc.)
- `context/` - App-level context (`AuthContext`)
- `hooks/` - Custom hooks (`useHeartbeat`)
- `lib/` - Client utilities and integrations (`firebase`, `imgbb`)

### State and rendering model
- Uses React local state and context for UI/session state
- Uses Next.js server/client component boundaries where needed
- Polling strategy for conversation and notification freshness in UI

## Authentication Flow (Client Perspective)
1. User authenticates with Firebase (email/password or configured providers).
2. Client stores Firebase session and tracks user via `AuthContext`.
3. Client exchanges Firebase UID with `/api/auth/token` to get app JWT when required.
4. JWT is attached to protected API calls (profile update, admin actions, reports, etc.).

## API Integration Surface
The client primarily consumes these backend domains:
- Auth: `/api/auth/token`
- User profile/actions: `/api/user`, `/api/user/[uid]`, `/api/user/action`, `/api/user/matches`, `/api/user/likes`
- Discovery: `/api/discover`
- Chat: `/api/chat/conversations`, `/api/chat/[otherUserId]`
- Notifications: `/api/notifications/unread`
- AI tools: `/api/ai`, `/api/ai/generate-reply`, `/api/ai/icebreakers`
- Admin: `/api/admin/*`

For full endpoint specs, see `../server/README.md`.

## Environment Variables (Client)
Set these in `.env.local`:

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=
NEXT_PUBLIC_IMGBB_API_KEY=
```

Notes:
- Any variable prefixed with `NEXT_PUBLIC_` is exposed to the browser by design.
- Never put private secrets in `NEXT_PUBLIC_*` variables.

## Local Development
### Prerequisites
- Node.js 20+
- npm 10+
- Firebase project configured
- MongoDB connection available (for full-stack local run)

### Install and run
```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Build and quality commands
```bash
npm run lint
npm run build
npm run start
```

## UX and performance notes
- Swipe card interactions use motion-driven gestures for fluid behavior.
- Image upload flow compresses files before sending to ImgBB to reduce payload size.
- Responsive navigation supports desktop sidebar and mobile-first interactions.

## Troubleshooting
### Firebase init issues
- Verify all `NEXT_PUBLIC_FIREBASE_*` variables are set and valid.
- Ensure your Firebase app allows the auth methods you use.

### Image upload failing
- Verify `NEXT_PUBLIC_IMGBB_API_KEY` is set.
- Check file type/size and browser network response for ImgBB errors.

### Blank or stale chat states
- Confirm users are matched before opening chat detail routes.
- Verify backend API returns data for your current `uid`.

## Client release checklist
- Confirm all env variables are configured per environment.
- Run lint/build and validate route-level navigation.
- Validate auth redirects and protected pages.
- Test responsive behavior on mobile and desktop.
- Smoke test AI pages and message send flows.

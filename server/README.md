# Flaree Server Documentation

## Overview
The Flaree server is implemented with Next.js Route Handlers under `app/api`. It provides REST-style endpoints for authentication token exchange, profile onboarding, discovery, swiping logic, matches, messaging, moderation, support, notifications, and AI utilities.

Persistence is backed by MongoDB (via Mongoose), and identity is anchored to Firebase UIDs. Application-level authorization is enforced through JWT for protected routes.

## Backend Stack
- Next.js 16 Route Handlers
- TypeScript
- MongoDB + Mongoose
- JSON Web Token (`jsonwebtoken`)
- AI integrations (OpenRouter/Gemini fallback)

## Project Backend Structure
- `app/api/` - API route handlers
- `models/` - Mongoose models (`User`, `Message`, `Report`, `Support`)
- `lib/mongodb.ts` - Connection and caching layer
- `lib/jwt.ts` - Token sign/verify helpers
- `lib/interests.ts` - Domain constants/validation constraints

## API Domains and Endpoints
### Auth
- `POST /api/auth/token`
  - Exchanges Firebase UID for app JWT
  - Creates role context in token payload (`uid`, `email`, `role`)

### User lifecycle and profile
- `POST /api/user` - Create user profile during onboarding
- `GET /api/user/[uid]` - Fetch profile by Firebase UID
- `PUT /api/user/[uid]` - Update profile (JWT required, self-only)

### Discovery and interaction
- `GET /api/discover?uid=...` - Fetch discovery queue excluding swiped/blocked users
- `POST /api/user/action` - `like`, `dislike`, `superlike`, `block`, `unblock`
- `GET /api/user/likes?uid=...` - Fetch admirers (liked you)
- `GET /api/user/matches?uid=...` - Fetch matched users
- `GET /api/user/blocked?uid=...` - Fetch blocked users
- `POST /api/user/reset-discovery` - Clear swipe history (JWT required: self or admin)
- `POST /api/user/heartbeat` - Update `lastActive`

### Chat and conversations
- `GET /api/chat/conversations?uid=...` - Conversation previews with unread metadata
- `GET /api/chat/[otherUserId]?uid=...` - Full message thread (match required)
- `POST /api/chat/[otherUserId]` - Send text/image message (match required)

### Notifications
- `GET /api/notifications/unread?uid=...` - Unread message count and latest sender

### User safety and support
- `POST /api/user/report` - Submit abuse report (JWT required; reporter must match token)
- `POST /api/user/support` - Submit support ticket

### Admin
All admin endpoints require JWT and `role=admin`.
- `GET /api/admin/stats`
- `GET /api/admin/users`
- `PATCH /api/admin/users`
- `DELETE /api/admin/users?id=...`
- `GET /api/admin/reports`
- `PUT /api/admin/reports/[id]`
- `GET /api/admin/support`
- `PATCH /api/admin/support/[id]`

### AI services
- `POST /api/ai`
- `POST /api/ai/generate-reply`
- `POST /api/ai/icebreakers`

AI provider strategy:
1. OpenRouter (if configured)
2. Gemini/Grok key fallback

## Data Model Summary
### User
Core fields:
- Identity: `firebaseUid` (unique), `email` (unique)
- Profile: `name`, `age`, `gender`, `interestedGender`, `bio`, `photos`, `interests`
- Extended profile: `job`, `education`, `city`, `hometown`, `languages`, `relationshipGoal`
- Social graph: `likedProfiles`, `dislikedProfiles`, `matches`, `blockedUsers`
- Presence and access: `lastActive`, `role`
- Geo: `location` (`2dsphere` index)

### Message
- `sender`, `receiver` (User references)
- `text`, `imageUrl`
- `read`
- timestamps

Constraint: each message must have text or image.

### Report
- `reporter`, `reportedUser`
- `reason`, `details`
- moderation `status` (`pending`, `resolved`, `dismissed`)

### Support
- `user`
- `message`
- `status` (`pending`, `replied`, `closed`)

## Security Model
- JWT verification for protected routes.
- RBAC for admin endpoints.
- Self-update protection on profile update route.
- Match-only enforcement on chat endpoints.
- Reporter-token consistency enforcement on report submission.

## Validation Rules (Key)
- `photos`: min 1, max constrained by domain constant
- `interests`: minimum constrained by domain constant
- `age`: minimum 18
- Enum checks for gender preference, relationship goals, report reasons, moderation statuses
- Message content requires text and/or image

## Environment Variables (Server)
### Required
```bash
MONGODB_URI=
JWT_SECRET=
```

### Optional (AI)
```bash
OPENROUTER_API_KEY=
OPENROUTER_MODEL=
GEMINI_API_KEY=
GROK_API_KEY=
GEMINI_MODEL=
```

### Also required for full-stack runtime
Public client variables are still needed because auth and upload start on client:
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

## Running the Server (Within Next.js App)
### Install
```bash
npm install
```

### Development
```bash
npm run dev
```

### Production
```bash
npm run build
npm run start
```

Server routes run at `http://localhost:3000/api/*`.

## Operational Notes
- Mongo connection is cached globally in dev to avoid repeated hot-reload reconnections.
- Indexes on user identity and geo fields support performant lookups/discovery.
- Conversation query patterns are optimized via sender/receiver indexes.

## Hardening Recommendations Before Production
- Replace any fallback/default JWT secret with a strong secret in all environments.
- Add centralized request schema validation (for example with Zod).
- Add rate limiting for auth, AI, and messaging routes.
- Add structured request logging and alerting.
- Add server-side Firebase token verification for stronger identity guarantees.

## Server QA Checklist
- Verify all protected routes reject missing/invalid tokens.
- Verify non-admin JWT is blocked from `/api/admin/*` routes.
- Verify non-matched users cannot read/send chat messages.
- Verify report submission rejects token/body UID mismatch.
- Verify discovery excludes blocked/disliked/liked users correctly.

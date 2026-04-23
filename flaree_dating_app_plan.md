# Flaree Dating Web Application Plan

## 1. Code Review & Current State Analysis
I have reviewed your current codebase in `d:\PROJECTS\flaree`. Here is a summary of what you have so far:
- **Framework & Tech Stack:** You are using Next.js 16 (App Router) with React 19 and Tailwind CSS v4.
- **Current UI:** You have built an excellent frontend skeleton in `app/page.tsx` that includes a Sidebar, Discover Panel (for swiping/matching), Chat Panel (for messaging and video calls), and a Help Panel (for AI assistance).
- **Design:** The code utilizes modern design classes (e.g., `glass-panel`, `spark-layer`, `bubble-in`, `bubble-out`), indicating a premium aesthetic.

**Observations & Missing Elements:**
- **State Management:** Currently, it only uses React `useState` and `useMemo` for static, mock data.
- **Backend/Database:** There is no database or backend logic connected yet.
- **Authentication:** No secure user login/signup mechanisms.
- **Real-Time Features:** Chat is mocked and lacks WebSocket/real-time integrations.
- **Routing:** Everything is currently baked into a single page rather than utilizing Next.js App Router's robust routing capabilities.

---

## 2. Full Requirements & Functionality for a Modern Dating App

To transition "Flaree" from a static UI to a fully functional dating web application, you will need the following core features:

### A. Core User Features
1. **Authentication & Onboarding:**
   - Email/Password, Google, Apple, and Phone Number (SMS OTP) login.
   - Multi-step onboarding: Gender, interests, sexual orientation, distance preferences, and uploading at least 3-6 photos.
2. **Profile Management:**
   - Edit bio, prompts (e.g., "A shower thought I recently had..."), job, education.
   - Media gallery management (drag and drop to reorder photos).
   - Profile verification (AI photo verification).
3. **Discover & Matching (The "Swipe" Deck):**
   - Geolocation-based user discovery (filter by distance, age, interests).
   - Swipe mechanics: Like (Right), Dislike (Left), Super Like (Up).
   - Match calculation algorithm (e.g., collaborative filtering or tag-based matching).
   - "It's a Match!" celebration screen.

### B. Engagement & Communication
1. **Real-time Chat:**
   - WebSocket-based instant messaging (using Socket.io, Supabase, or Firebase).
   - Read receipts, typing indicators, and online status.
   - Send text, voice notes, and GIFs.
2. **Audio & Video Calls:**
   - WebRTC integration for secure, in-app video/audio dating.
3. **Push Notifications:**
   - Browser/mobile alerts for new matches and messages.

### C. Monetization & Premium Features (Optional but Recommended)
1. **Premium Tiers (Flaree Gold/Plus):**
   - See who liked you before swiping.
   - Unlimited swipes & 5 Free Super Likes a day.
   - Rewind (undo a left swipe).
   - "Travel" mode to change location.

### D. Safety & Moderation
1. **Blocking & Reporting:**
   - Report users for inappropriate behavior.
   - Block unmatched users.
2. **AI Content Moderation:**
   - Automatically blur/flag NSFW images uploaded to the platform or sent in chat.

---

## 3. Suggestions & Recommended Tech Stack

To build the requirements above, I highly recommend the following architecture:

* **Backend / BaaS:** **Supabase** or **Firebase**. Both provide Authentication, PostgreSQL/NoSQL databases, Storage (for images), and built-in Real-Time subscriptions for your chat.
* **Database ORM (If building a custom Node backend):** **Prisma** with PostgreSQL.
* **Animations:** Use **Framer Motion** for smooth, native-feeling swipe animations.
* **State Management:** **Zustand** (for global state like user profile, chat notifications) + **React Query (TanStack)** (for server data fetching and caching).
* **Styling:** You are already using Tailwind CSS. Keep expanding your custom classes. Add `clsx` and `tailwind-merge` for dynamic utility class merging.

---

## 4. Professional Folder Structure

Your current setup is a basic Next.js initialized structure. To scale a complex app like Flaree, you need a robust architecture. I recommend a "Feature-Sliced" or modular approach inside the Next.js `app` directory.

Here is the professional folder structure you should adopt:

```text
flaree/
├── public/                 # Static assets (images, icons, fonts)
├── src/                    # Moving all code to 'src' keeps the root clean
│   ├── app/                # Next.js App Router
│   │   ├── (auth)/         # Route Group for Authentication
│   │   │   ├── login/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── (main)/         # Route Group for Main App features
│   │   │   ├── discover/page.tsx
│   │   │   ├── chat/page.tsx
│   │   │   ├── chat/[id]/page.tsx  # Dynamic route for specific chat
│   │   │   └── profile/page.tsx
│   │   ├── api/            # Next.js API Routes (Backend logic)
│   │   ├── layout.tsx      # Root layout
│   │   └── page.tsx        # Landing Page / Splash screen
│   │
│   ├── components/         # Reusable UI components
│   │   ├── ui/             # Generic atomic components (Buttons, Inputs, Modals)
│   │   ├── cards/          # Swipe cards, Match cards
│   │   ├── chat/           # Chat bubbles, input bars
│   │   └── layout/         # Sidebar, Bottom Nav
│   │
│   ├── features/           # Feature-specific logic & components
│   │   ├── auth/           # Auth forms, providers
│   │   ├── matching/       # Swipe logic, algorithms
│   │   └── messaging/      # Real-time chat logic, WebRTC
│   │
│   ├── hooks/              # Custom React Hooks
│   │   ├── useAuth.ts
│   │   ├── useSwipe.ts
│   │   └── useGeolocation.ts
│   │
│   ├── lib/                # Utility functions & 3rd party configurations
│   │   ├── db.ts           # Database connection (Prisma/Supabase)
│   │   ├── utils.ts        # Helper functions (e.g., date formatting, cn)
│   │   └── validations.ts  # Zod schemas for forms
│   │
│   ├── types/              # Global TypeScript definitions
│   │   ├── user.d.ts
│   │   └── match.d.ts
│   │
│   └── store/              # Global State (Zustand/Redux)
│       ├── useUserStore.ts
│       └── useChatStore.ts
│
├── .env.local              # Environment variables
├── next.config.ts          # Next.js Config
├── package.json
├── tailwind.config.ts      # Tailwind Configuration
└── tsconfig.json
```

### Next Steps:
1. **Restructure:** Move your existing `app/page.tsx` components into the `src/components` and `src/features` folders.
2. **Database Setup:** Choose a backend (e.g., Supabase) and design your data models (Users, Matches, Messages).
3. **Authentication:** Implement login and secure your routes.

Let me know which part you would like to tackle first! I can help you implement the database schema, add real swipe animations with Framer Motion, or set up the new folder structure.

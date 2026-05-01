<div align="center">
  <img src="https://flaree.vercel.app/favicon.png" alt="Flaree Logo" width="150" height="150" />
  <h1>Flaree Dating Platform</h1>
  <p>A modern, high-performance dating and social discovery platform built with Next.js, React, and MongoDB.</p>

  <a href="https://flaree.vercel.app" target="_blank">
    <img src="https://img.shields.io/badge/Live_Demo-🚀_Visit_Flaree.vercel.app-FF3366?style=for-the-badge&logo=vercel" alt="Live Demo" />
  </a>
</div>

---

## 📖 Overview

**Flaree** is a comprehensive, production-ready full-stack dating platform designed to foster meaningful connections. Built on a modern tech stack featuring **Next.js 16**, **React 19**, and **Tailwind CSS v4**, it delivers a seamless, native-like user experience across all devices.

The platform includes advanced features such as AI-assisted conversation starters, robust moderation tooling, real-time messaging, and comprehensive matching algorithms, all backed by a scalable **MongoDB** database and secure **Firebase & NextAuth** authentication.

## ✨ Key Features

### User Experience
- **Sleek, Responsive UI**: A mobile-first, fluid glassmorphism design system optimized for all screen sizes.
- **Advanced Discovery**: Intuitive swiping and matching interface with customized algorithmic recommendations based on interests and location.
- **Real-Time Communication**: Instant messaging and notification system between matched users.
- **AI Integration**: Intelligent AI conversation starters powered by Gemini/OpenRouter to break the ice.

### Security & Authentication
- **Multi-Provider Auth**: Secure authentication supporting both traditional Email/Password (via Firebase) and Google OAuth (via NextAuth).
- **Auto-Linking**: Seamlessly links users' Google and Email accounts to prevent duplicate profiles.
- **JWT Protection**: All sensitive API routes are secured with robust JWT (JSON Web Token) validation.

### Administration & Moderation
- **Admin Dashboard**: Comprehensive analytics, user management, and platform health monitoring.
- **Ticketing System**: Built-in support and moderation ticket resolution workflow.
- **Content Moderation**: Tools to review flagged profiles and manage community standards.

## 🛠️ Technology Stack

<div align="center">
  <img src="https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=white" alt="Firebase" />
  <img src="https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" alt="Vercel" />
</div>
<br />

| Category | Technologies |
|---|---|
| **Framework** | Next.js 16 (App Router + Server Actions) |
| **Frontend** | React 19, TypeScript, Tailwind CSS v4 |
| **Backend** | Next.js Route Handlers (Node.js) |
| **Database** | MongoDB, Mongoose |
| **Authentication**| Firebase Auth, NextAuth.js, JWT |
| **Media Storage** | ImgBB API |
| **Animations** | Framer Motion, Lottie |

## 🚀 Quick Start

### 1. Prerequisites
Ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18 or higher)
- [npm](https://npmjs.com/) (v9 or higher)

### 2. Installation
Clone the repository and install the dependencies:
```bash
git clone https://github.com/connectdipta/flaree.git
cd flaree
npm install
```

### 3. Environment Configuration
Create a `.env.local` file in the root directory and configure the following required variables:

```env
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_super_secret_string
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Database
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/flareeDB

# JWT Secret for API Protection
JWT_SECRET=your_jwt_secret_key

# External APIs
NEXT_PUBLIC_IMGBB_API_KEY=your_imgbb_key
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-1.5-flash
OPENROUTER_API_KEY=your_openrouter_api_key
```

### 4. Running the Development Server
Start the local development server:
```bash
npm run dev
```
Navigate to `http://localhost:3000` in your browser.

## 📁 Project Structure

```text
flaree/
├── app/                  # Next.js App Router (Frontend Pages & Layouts)
│   ├── (auth)/           # Authentication routes (login, signup)
│   ├── (main)/           # Main application routes (discovery, matches, profile)
│   ├── admin/            # Administrative dashboard and management
│   └── api/              # Server-side Route Handlers (See app/api/README.md)
├── components/           # Modular, reusable React components
├── context/              # React Context Providers (Auth, Theme)
├── hooks/                # Custom React hooks
├── lib/                  # Utility functions, database connections, integrations
├── models/               # Mongoose database schemas
├── public/               # Static assets (images, icons)
└── types/                # TypeScript type definitions
```

## 📚 Documentation
For detailed information regarding specific system architectures, please refer to:
- **Server API Documentation**: [`app/api/README.md`](app/api/README.md)
- **Deployment Guide**: Built and optimized for deployment on Vercel. Standard `vercel --prod` pipeline supported.

## 🤝 Contributing
Contributions are welcome. Please open an issue or submit a pull request with your suggested changes or features. Ensure that your code adheres to the existing ESLint and TypeScript rules.

## 📄 License
This project is proprietary and confidential. Unauthorized copying, distribution, or modification is strictly prohibited.

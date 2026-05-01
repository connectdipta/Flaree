# Flaree Server API Documentation

Welcome to the **Flaree Server API Documentation**. This directory (`app/api/`) contains all the Next.js Route Handlers that serve as the backend for the Flaree dating platform. 

The API is built natively within Next.js 16 App Router architecture, leveraging serverless edge functions for high performance, scalability, and secure data handling.

---

## 🏛️ Architecture Overview

The Flaree backend is fully decoupled from the client via standardized RESTful JSON endpoints. 
- **Database:** MongoDB via Mongoose ORM.
- **Security:** Endpoints utilize custom JSON Web Token (JWT) validation middleware alongside NextAuth and Firebase validations.
- **State:** Stateless architecture designed for serverless environments (e.g., Vercel).

## 🗄️ Database Schemas (Models)

The underlying MongoDB database is structured using the following primary Mongoose models (found in `/models`):

1. **User (`models/User.ts`)**: Represents a platform member. Contains demographics, interests, location data, roles (`user`, `admin`), and visual assets.
2. **Interaction (`models/Interaction.ts`)**: Tracks the discovery engine actions (likes, passes) between users. Used to calculate matches.
3. **Match (`models/Match.ts`)**: Created when two users mutually 'like' each other. Holds metadata about the connection.
4. **Message (`models/Message.ts`)**: Stores the chat history between matched users.
5. **SupportTicket (`models/SupportTicket.ts`)**: User-generated tickets for moderation, bugs, or account issues.

---

## 🔒 Authentication Flow

Flaree utilizes a hybrid authentication approach:
1. **Client Side**: Users authenticate via Firebase (Email/Password) or NextAuth (Google OAuth).
2. **API Exchange**: The client sends the provider's UID to `POST /api/auth-token`.
3. **JWT Generation**: If the user exists, the server signs a secure HTTP JWT (`JWT_SECRET`) and returns it.
4. **Authorization**: The client includes this JWT in the `Authorization: Bearer <token>` header for all subsequent protected API requests. The server validates this using the `authenticateRequest` utility (`lib/jwt.ts`).

---

## 📡 API Route Directory

### Authentication & Identity
| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/api/auth-token` | `POST` | Exchanges a Firebase/Google UID for a Flaree JWT session token. Auto-links OAuth providers. | No |
| `/api/user` | `POST` | Creates a new user profile upon signup completion. | No |
| `/api/user/[uid]` | `GET` | Fetches a user profile by their specific UID. | No |
| `/api/user/[uid]` | `PUT` | Updates an existing user's profile data. | Yes (Self) |
| `/api/user/[uid]` | `DELETE`| Completely deletes a user account and associated data. | Yes (Self) |

### Discovery & Matching
| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/api/discovery` | `GET` | Retrieves a queue of potential matches based on user preferences and location. Filters out users already interacted with. | Yes |
| `/api/interactions`| `POST` | Records a 'like' or 'pass' on a specific profile. Triggers match creation if mutual. | Yes |
| `/api/matches` | `GET` | Retrieves all active, mutual matches for the authenticated user. | Yes |

### Real-Time Messaging
| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/api/messages/[matchId]`| `GET` | Fetches the chronological message history for a specific match. | Yes (Participant) |
| `/api/messages/[matchId]`| `POST` | Sends a new message to a specific match. | Yes (Participant) |

### AI Integration
| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/api/ai/suggestion` | `POST` | Generates a contextual conversation starter using Gemini/OpenRouter based on match profiles. | Yes |

### Administration & Support
| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/api/admin/stats` | `GET` | Aggregates platform-wide analytics (user counts, match rates, active tickets). | Yes (Admin) |
| `/api/admin/users` | `GET` | Retrieves paginated list of all platform users for moderation. | Yes (Admin) |
| `/api/support` | `POST` | Submits a new support or moderation ticket. | Yes |
| `/api/support` | `GET` | Retrieves all tickets (Admin) or user's own tickets. | Yes |
| `/api/support/[id]` | `PUT` | Updates ticket status (e.g., Open -> Resolved). | Yes (Admin) |

---

## 🚨 Error Handling

The API adheres to standard HTTP status codes:
- **`200/201`**: Success / Created
- **`400`**: Bad Request (Invalid validation, missing parameters)
- **`401`**: Unauthorized (Missing or invalid JWT token)
- **`403`**: Forbidden (Valid token, but lacks required permissions/roles)
- **`404`**: Not Found (Resource does not exist)
- **`409`**: Conflict (e.g., Duplicate email during signup)
- **`500`**: Internal Server Error (Database failure, external API crash)

All errors are returned in a standardized JSON format:
```json
{
  "error": "Human readable error message",
  "details": "Technical details (development environments only)",
  "validationErrors": [ ... ]
}
```

## 🛠️ Development Notes
- When adding new routes, ensure they properly implement the `authenticateRequest(req)` utility if they expose PII (Personally Identifiable Information).
- Database connections in serverless environments are managed via the `connectToDatabase()` utility (`lib/mongodb.ts`) which caches connections to prevent connection exhaustion.

# AI File Chatbot

A full-stack application where users register/login (email + password or Google),
upload documents (PDF, DOCX, TXT, CSV), and chat with those documents using a
**Retrieval-Augmented Generation (RAG)** pipeline. Answers are grounded strictly
in the uploaded files — the assistant does not hallucinate outside knowledge.

---

## 1. Project Overview

- Upload PDF / DOCX / TXT / CSV files.
- Files are processed in the background: text extraction → cleaning → chunking →
  embeddings → stored in PostgreSQL with **pgvector**.
- Ask questions about one file or across multiple selected files.
- The backend embeds the question, retrieves the most relevant chunks via cosine
  similarity, and asks the LLM to answer **only** from those chunks.
- Full user isolation: every file, chunk, embedding, and conversation is scoped
  to the authenticated user.

## 2. Architecture

```
Browser (React + Vite SPA)
      │  REST /api  (JWT cookie or Bearer token)
      ▼
Express API  ──►  Auth (JWT, Google OAuth)
      │
      ├─► File upload (Multer, secure storage)
      │        └─► Background processing:
      │              extract → clean → chunk → embed → store
      │
      └─► Chat (RAG):
             question → embed → pgvector search → LLM → grounded answer
      ▼
PostgreSQL + pgvector   (users, files, document_chunks[embedding], conversations, messages)
      ▲
AI provider (OpenAI-compatible; configurable via env)
```

## 3. Technologies

- **Frontend:** React 18, Vite, React Router 6, Axios, plain modern CSS.
- **Backend:** Node.js, Express, Prisma ORM, Multer, bcryptjs, jsonwebtoken, zod.
- **Database:** PostgreSQL with the `pgvector` extension.
- **AI/RAG:** Any OpenAI-compatible embeddings + chat completions API.

## 4. Folder Structure

```
.
├── package.json                 # root helper scripts
├── README.md
├── .gitignore
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.js
│   │   └── migrations/
│   │       └── 20260907000000_init/migration.sql
│   └── src/
│       ├── server.js            # entry point
│       ├── app.js               # express app + middleware wiring
│       ├── config/              # env.js, prisma.js
│       ├── controllers/         # auth, file, chat
│       ├── middleware/          # auth, validate, upload, errorHandler
│       ├── routes/              # authRoutes, fileRoutes, chatRoutes
│       ├── services/            # authService, googleAuthService, fileService, conversationService
│       ├── ai/                  # aiClient, embeddingService
│       ├── file-processing/     # pdf/docx/txt/csv extractors, cleaner, chunker
│       ├── rag/                 # vectorSearchService, chatService
│       └── utils/               # ApiError, asyncHandler, jwt, validators
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    ├── index.html
    └── src/
        ├── main.jsx, App.jsx
        ├── components/          # Navbar, Sidebar, FileUploader, ChatMessage, ChatInput, ...
        ├── pages/               # Login, Register, Dashboard, Files, Chat, Profile, GoogleCallback
        ├── layouts/             # DashboardLayout
        ├── context/             # AuthContext, ToastContext
        ├── hooks/               # useFiles
        ├── routes/              # ProtectedRoute
        ├── services/            # api, authApi, fileApi, chatApi
        ├── utils/               # format
        └── styles/              # index.css
```

## 5. Prerequisites

- Node.js 18+ (tested on Node 24)
- PostgreSQL 14+ with the `pgvector` extension available
- An OpenAI-compatible API key (for embeddings + chat)
- (Optional) Google OAuth credentials for "Continue with Google"

## 6. PostgreSQL Setup

Create the database:

```sql
CREATE DATABASE ai_file_chatbot;
```

Then set `DATABASE_URL` in `backend/.env` (see below). Example:

```
postgresql://postgres:postgres@localhost:5432/ai_file_chatbot?schema=public
```

## 7. pgvector Setup

The `pgvector` extension must be installed on your Postgres server.

- **Docker (easiest):**
  ```bash
  docker run --name pgvector -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d pgvector/pgvector:pg16
  ```
- **macOS (Homebrew):** `brew install pgvector`
- **Ubuntu/Debian:** `sudo apt install postgresql-16-pgvector` (match your PG version)
- **Windows:** use the Docker image above, or build pgvector from source.

The migration (`prisma migrate deploy`) runs `CREATE EXTENSION IF NOT EXISTS vector;`
automatically, so you only need the extension files installed on the server.

> **Embedding dimension must match.** The migration creates
> `document_chunks.embedding vector(1536)` for `text-embedding-3-small`.
> If you change `EMBEDDING_MODEL`, update `EMBEDDING_DIM` **and** the dimension
> in `prisma/migrations/.../migration.sql` before migrating.

## 8. Google OAuth Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create/select a project → **APIs & Services → Credentials**.
3. Configure the OAuth consent screen (External, add your email as a test user).
4. **Create Credentials → OAuth client ID → Web application.**
5. Add an **Authorized redirect URI**:
   ```
   http://localhost:5000/api/auth/google/callback
   ```
6. Copy the Client ID and Client Secret into `backend/.env`:
   ```
   GOOGLE_CLIENT_ID=...
   GOOGLE_CLIENT_SECRET=...
   GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback
   ```

If these are left blank, email/password auth still works; the Google button will
return a friendly error.

## 9. AI Provider Setup

The backend uses any **OpenAI-compatible** API. Configure it in `backend/.env`:

```
AI_BASE_URL=https://api.openai.com/v1
AI_API_KEY=sk-...
AI_MODEL=gpt-4o-mini
EMBEDDING_MODEL=text-embedding-3-small
EMBEDDING_DIM=1536
```

Other providers work by changing `AI_BASE_URL` (e.g. OpenRouter, Together, or a
local Ollama server running in OpenAI-compatible mode). If you switch the
embedding model, keep `EMBEDDING_DIM` and the SQL vector dimension in sync.

If `AI_API_KEY` is not set, uploads will be stored but processing will fail with a
clear message, and chat will report that AI is not configured.

## 10. Environment Variables

**backend/.env** (copy from `backend/.env.example`):

| Variable | Purpose |
| --- | --- |
| `PORT` | Backend port (default 5000) |
| `NODE_ENV` | `development` or `production` |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Secret for signing JWTs |
| `JWT_EXPIRES_IN` | Token lifetime (e.g. `7d`) |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_CALLBACK_URL` | Google OAuth |
| `AI_BASE_URL` / `AI_API_KEY` / `AI_MODEL` / `EMBEDDING_MODEL` / `EMBEDDING_DIM` | AI provider |
| `UPLOAD_DIR` | Folder for uploaded files (default `uploads`) |
| `MAX_FILE_SIZE` | Max upload size in bytes (default 10 MB) |

**frontend/.env** (copy from `frontend/.env.example`):

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | API base path (default `/api`, proxied in dev) |
| `VITE_API_ORIGIN` | Backend origin for the Google redirect (default `http://localhost:5000`) |

## 11. Database Migration

```bash
cd backend
cp .env.example .env      # then edit .env
npm install
npx prisma generate
npx prisma migrate deploy   # applies the init migration (enables pgvector + creates tables)
npm run db:seed             # optional: creates demo@example.com / Password123
```

> During local development you can also use `npx prisma migrate dev`.

## 12. Running the Backend

```bash
cd backend
npm run dev        # nodemon, http://localhost:5000
# or
npm start
```

Health check: `GET http://localhost:5000/api/health`.

## 13. Running the Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev        # http://localhost:5173
```

The Vite dev server proxies `/api` to `http://localhost:5000`, so cookies and
CORS work out of the box.

## 14. API Documentation

All protected routes require a JWT (sent automatically via httpOnly cookie, or as
`Authorization: Bearer <token>`). Responses are `{ success, data }` or
`{ success: false, error: { message, details? } }`.

**Auth**
- `POST /api/auth/register` — `{ name, email, password, confirmPassword }`
- `POST /api/auth/login` — `{ email, password }`
- `POST /api/auth/logout`
- `GET  /api/auth/me`
- `GET  /api/auth/google` — starts Google OAuth
- `GET  /api/auth/google/callback` — Google redirect target

**Files**
- `POST   /api/files/upload` — multipart form field `file`
- `GET    /api/files`
- `GET    /api/files/:id`
- `GET    /api/files/:id/status`
- `DELETE /api/files/:id`

**Chat**
- `POST   /api/chat` — `{ message, fileIds: string[], conversationId? }`
- `GET    /api/conversations`
- `GET    /api/conversations/:id`
- `DELETE /api/conversations/:id`
- `POST   /api/conversations/:id/messages` — `{ message }`

## 15. File Processing Flow

1. File uploaded via Multer with a secure random stored name.
2. Metadata saved to `files` (status `PENDING`).
3. Background job sets status `PROCESSING`.
4. Text extracted per type:
   - **PDF** — page by page (page numbers stored with chunks).
   - **DOCX** — paragraph text via `mammoth` (not binary).
   - **TXT** — read directly.
   - **CSV** — each row rendered as `Key: Value` lines, grouped into chunks.
5. Text cleaned, split into overlapping ~1000-char chunks.
6. Embeddings generated in batches and stored in `document_chunks.embedding`.
7. Status set to `READY` (or `FAILED` with an error message).

## 16. RAG Architecture

```
question ─► embed ─► pgvector cosine search (scoped to selected, owned files)
        ─► top-K chunks ─► prompt with strict "answer only from context" system rule
        ─► LLM ─► grounded answer (+ source/page citations)
```

If no relevant chunks are found, the assistant replies:
> "I couldn't find this information in the uploaded document."

## 17. Troubleshooting

- **`extension "vector" is not available`** — pgvector isn't installed on the
  server. Use the `pgvector/pgvector` Docker image or install the extension.
- **Dimension mismatch on insert** — `EMBEDDING_DIM` / the SQL `vector(N)` size
  doesn't match your embedding model's output. Align them and re-migrate.
- **Chat says AI is not configured** — set `AI_API_KEY` (and `AI_BASE_URL`).
- **Google button fails** — set `GOOGLE_CLIENT_ID/SECRET` and the exact redirect URI.
- **CORS/cookie issues in prod** — set `CLIENT_URL` to your frontend origin and
  serve over HTTPS (cookies use `SameSite=None; Secure` in production).
- **Prisma client not generated** — run `npx prisma generate` in `backend/`.

---

## Implemented Features

- Email/password auth (bcrypt hashing) + JWT (httpOnly cookie & Bearer).
- Google OAuth (new user, existing user, account linking, error handling, logout).
- Protected frontend routes; unauthenticated users redirected to `/login`.
- File upload with drag & drop, type/size/empty validation, secure filenames.
- Background processing with live status (PENDING → PROCESSING → READY/FAILED).
- PDF (page-aware), DOCX, TXT, CSV extraction + cleaning + chunking.
- Embeddings + pgvector cosine similarity search.
- RAG chat grounded in documents, single- and multi-file selection, source citations.
- Conversation history (list, open, delete) persisted in PostgreSQL.
- Dashboard, Files (search/filter/sort/delete), Chat, Profile pages — responsive.
- Toasts, loading spinners, empty states, error states.
- Centralized error handling, rate-limited auth, CORS, input validation, ownership checks.

## Manual Configuration Checklist

1. Install PostgreSQL and the pgvector extension (Docker image recommended).
2. Create the database and set `backend/.env` (`DATABASE_URL`, `JWT_SECRET`).
3. Add an AI provider key (`AI_API_KEY`, `AI_BASE_URL`, models).
4. (Optional) Add Google OAuth credentials + redirect URI.
5. Run migrations: `cd backend && npx prisma migrate deploy`.
6. Start backend (`npm run dev`) and frontend (`npm run dev`).

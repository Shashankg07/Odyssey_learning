# Odyssey Learn

Full-stack learning app: sign up, pick a topic and difficulty, work through five AI-generated questions one at a time, get one hint per question, and optionally request AI grading of your saved answers.

**Stack:** React (Vite), Express, MongoDB (Mongoose), JWT auth, OpenAI (optional; falls back without a key).

## Architecture

- **Client:** React SPA (Vite). The UI keeps navigation and form state in memory; the JWT lives in `localStorage` and is sent on protected API calls.
- **Server:** Express handles HTTP, CORS, and rate limiting. Request bodies are validated with **Zod**. Protected routes use **JWT** middleware; passwords are hashed with bcrypt.
- **Data:** **Mongoose** models persist users and learning sessions in **MongoDB**. Session progress, answers, hints, and grades are stored on the server and scoped by authenticated user id.
- **API contract:** OpenAPI 3 is defined in `server/src/docs/openapi.js` and served as JSON at `/api/openapi.json`, with **Swagger UI** at `/api/docs`.
- **AI:** All LLM calls go through `server/src/services/aiService.js`. Question generation asks for exactly five structured items without leaking answers. Assistance returns hints and guidance only (no full solutions). Grading returns structured feedback (score, summary, strengths, improvements) without rewriting the user’s answer as a model solution. Without `OPENAI_API_KEY`, the app uses deterministic fallbacks so local development still works.

## Local setup

1. **Install dependencies** (from the repo root):

   ```bash
   npm install
   ```

2. **Environment:** copy the example file and adjust values as needed.

   ```bash
   cp .env.example .env
   ```

3. **MongoDB:** run MongoDB locally (default URI in `.env.example` is `mongodb://localhost:27017/odyssey_learn`), or set `MONGODB_URI` to your instance.

4. **Start dev servers** (API + Vite client):

   ```bash
   npm run dev
   ```

   - App UI: [http://localhost:5173](http://localhost:5173)  
   - API: [http://localhost:5000](http://localhost:5000)  
   - API docs (Swagger): [http://localhost:5000/api/docs](http://localhost:5000/api/docs)

5. **Optional demo user:**

   ```bash
   npm run seed
   ```

   Then sign in with `demo@odyssey.dev` / `password123`.

### Environment variables

| Variable | Notes |
| --- | --- |
| `MONGODB_URI` | MongoDB connection string (required). |
| `JWT_SECRET` | Secret for signing tokens. In production it must be at least 32 characters and not a placeholder value. |
| `PORT` | API port; default `5000`. |
| `CLIENT_URL` | Allowed browser origin for CORS (e.g. `http://localhost:5173` in dev). |
| `VITE_API_URL` | Client → API base URL (e.g. `http://localhost:5000/api`). |
| `OPENAI_API_KEY` | Optional; real LLM features when set. |
| `OPENAI_MODEL` | Optional; defaults to `gpt-4o-mini`. |
| `TRUST_PROXY` | Set to `1` when the API is behind a single reverse proxy (for rate-limit IP handling). |

## Docker

From the project root (with Docker installed):

```bash
docker compose up --build -d
```

Open [http://localhost:5000](http://localhost:5000) for the bundled UI and API. For `JWT_SECRET` in production-like runs, use at least 32 characters (or rely on a safe value from `docker-compose.yml` / `.env` as documented there).

Stop:

```bash
docker compose down
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Client + server in development |
| `npm run build` | Production build of the client |
| `npm start` | Run the server (production build expects built client where configured) |
| `npm test` | Server tests |
| `npm run lint` | Lint the client |

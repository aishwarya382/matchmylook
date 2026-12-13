# MatchMyLook

**MatchMyLook** is a MERN stack AI fashion styling web application. Upload a photo of any dress or outfit and receive tailored accessory pairings—including jewelry (earrings, necklace, bracelet, rings), footwear, bags, belts, hair accessories, and lip shades—complete with color swatches, stylist reasoning, occasion regeneration, and shopping search links.

---

## Tech Stack

- **Backend**: Node.js, Express, MongoDB + Mongoose, JWT + bcryptjs, Multer, Cloudinary
- **Security & Validation**: `helmet`, `cors`, `express-rate-limit`, `express-validator`, image magic-byte verification
- **Vision & Styling AI**: Google Gemini Vision (`gemini-2.5-flash`) or Anthropic Claude Vision (`claude-sonnet-4-20250514`)
- **Frontend**: React (Vite), Tailwind CSS, React Router, Axios, Lucide Icons, React Hot Toast

---

## Folder Structure

```text
matchmylook1/
├── client/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── api/client.js
│       ├── components/
│       │   ├── DressAttributesPanel.jsx
│       │   ├── FilterBar.jsx
│       │   ├── Navbar.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── RecommendationCard.jsx
│       │   ├── ResultSkeleton.jsx
│       │   └── UploadDropzone.jsx
│       ├── context/AuthContext.jsx
│       ├── pages/
│       │   ├── AuthPage.jsx
│       │   ├── LandingPage.jsx
│       │   ├── MyLooksPage.jsx
│       │   ├── ResultPage.jsx
│       │   └── UploadPage.jsx
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
├── server/
│   ├── server.js
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── app.js
│       ├── config/
│       │   ├── cloudinary.js
│       │   └── db.js
│       ├── controllers/
│       │   ├── authController.js
│       │   └── lookController.js
│       ├── middleware/
│       │   ├── authMiddleware.js
│       │   ├── errorMiddleware.js
│       │   ├── uploadMiddleware.js
│       │   └── validateMiddleware.js
│       ├── models/
│       │   ├── Look.js
│       │   └── User.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   └── lookRoutes.js
│       └── services/
│           └── aiService.js
└── README.md
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v24)
- **MongoDB** (local MongoDB instance or MongoDB Atlas connection URI)
- **Cloudinary** account (Cloud Name, API Key, API Secret)
- **AI API Key**: Google Gemini API key (recommended) or Anthropic API key

---

## Setup Instructions

### 1. Start MongoDB (Local / Docker or Atlas)

**Option A — Local Docker MongoDB (recommended if port 27017 is blocked outbound):**

```bash
docker compose up -d
# or from server/:
npm run db:up
```

Then use `MONGO_URI=mongodb://127.0.0.1:27017/matchmylook` in `server/.env`.

**Option B — MongoDB Atlas:**
Use `mongodb+srv://<USER>:<URL_ENCODED_PASSWORD>@<cluster>.mongodb.net/matchmylook?retryWrites=true&w=majority`.

### 2. Configure Backend (`/server`)

```bash
cd server
npm install
```

Create `server/.env` from `server/.env.example`:

```bash
cp .env.example .env
```

Fill in the environment variables in `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=mongodb://127.0.0.1:27017/matchmylook
JWT_SECRET=your_super_secret_jwt_key_at_least_32_chars
JWT_EXPIRES_IN=7d

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Supported: gemini | anthropic
AI_PROVIDER=gemini
AI_API_KEY=your_ai_api_key
AI_MODEL=
```

Start the Express backend:

```bash
npm run dev
```

The API will listen on `http://localhost:5000` (health check at `GET /api/health`).

### 3. Configure Frontend (`/client`)

```bash
cd client
npm install
```

> **Windows Application Control note:** `client/package.json` uses npm `overrides` for `@rollup/wasm-node` and `esbuild-wasm` so Vite runs cleanly without unsigned `.node` or `.exe` native binaries.

Optionally create `client/.env` from `client/.env.example`:

```bash
cp .env.example .env
```

Start the Vite dev server:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Troubleshooting MongoDB

If `server` logs a MongoDB connection error on startup:

1. **Outbound port `27017` blocked by Wi-Fi / ISP / Firewall**:
   - Test with a **mobile hotspot** to verify if your primary network blocks port `27017`.
   - Or run MongoDB locally via **Docker** (`docker compose up -d`) or **MongoDB Community Server** and set `MONGO_URI=mongodb://127.0.0.1:27017/matchmylook` in `server/.env`.
2. **Atlas IP Whitelist**:
   - In MongoDB Atlas → **Network Access** → **Add IP Address**, add your current IP (or `0.0.0.0/0` **for development only**).
3. **Authentication Failed**:
   - Verify the database username and password in **Atlas → Database Access**.
   - **URL-encode special characters** in the password (for example `@` → `%40`, `:` → `%3A`, `#` → `%23`, `/` → `%2F`).
4. **Health Check**:
   - Visit `http://localhost:5000/api/health` to inspect `{ database: { connected, state } }` without restarting the server.

---

## API Reference

### Auth
- `POST /api/auth/register` — Register a new user (`name`, `email`, `password`)
- `POST /api/auth/login` — Authenticate and receive JWT (`email`, `password`)
- `GET /api/auth/me` — Fetch current authenticated user (requires `Bearer <token>`)

### Looks (Protected — requires `Authorization: Bearer <token>`)
- `POST /api/looks/analyze` — Multipart upload (`image` file: JPG/PNG/WEBP, max 5MB) + optional `occasion`, `budget`, `gender`, `stylePreference`
- `GET /api/looks` — List user's looks (supports `?occasion=...` and `?saved=true`)
- `GET /api/looks/:id` — Get a single look
- `POST /api/looks/:id/regenerate` — Re-generate accessory recommendations for an existing look with updated `occasion` / filters
- `PATCH /api/looks/:id/save` — Save or unsave a look (`{ "isSaved": true }`)
- `DELETE /api/looks/:id` — Delete look from MongoDB and clean up Cloudinary asset

# AgriSmart (Cooperative Farming System) — Technical Explanation

This document explains **what each technology is and why it is used**, **how the AI chatbot and smart modules are built**, the **projects/modules**, **algorithms and decision logic**, **complete technology stack**, and **every file in this project**.

---

## 0. Simple Guide: What Is Used Here & How It Works

### What Is React? (Why React Is Used Here)
- **What it is:** React (`18.3.1`) is a JavaScript library for building interactive user interfaces out of reusable pieces called **components** (like `Button`, `FarmOwnerDashboard`, `FloatingChatbot`, `AICropAdvisor`).
- **How it works:** Instead of reloading the whole webpage every time you click a button, React updates only the parts of the page that changed using state (`useState`, `useEffect`, `useMemo`, `useCallback`) and a fast in-memory **Virtual DOM**.
- **How it is used in AgriSmart:** Every screen, dashboard, modal, chart, and chatbot in `project/src/components/` is a React component (49 components total). Paired with **React Router DOM**, switching between `/login`, `/farm-owner`, `/farm-worker`, `/buyer`, `/renter`, and `/admin` feels instant like a native app (a **Single-Page Application / SPA**).

### Other Core Technologies Explained Simply
| Technology | What Is It? | Why It Is Used in AgriSmart |
| --- | --- | --- |
| **TypeScript** | JavaScript with strict data types (`interface` / `type`). | Catches bugs before running the app (e.g., making sure `Land`, `Job`, `CropProfile`, and `AuthSession` have the right fields). |
| **Vite** | Modern frontend dev server and build tool. | Starts the app quickly, hot-reloads edits instantly, forwards `/api` requests to the backend (`localhost:3000`), and bundles optimized files into `project/dist/`. |
| **Tailwind CSS** | Utility-first CSS framework using classes like `flex`, `bg-white`, `rounded-2xl`, `p-6`. | Styles responsive dashboards, cards, buttons, and dark/light modes directly inside TSX files without writing huge separate CSS files. |
| **Node.js** | Runtime that lets JavaScript run on the server (outside the browser). | Runs the backend API (`project/server/index.js`) on port `3000`. |
| **Express** | Lightweight Node.js web framework for creating REST APIs. | Handles URL routes like `/api/auth/login`, `/api/lands`, `/api/jobs`, `/api/ai`, and `/api/send-support-email`. |
| **MongoDB** | NoSQL database that stores data as flexible JSON-like documents. | Stores users, profiles, farm lands, jobs, applications, workers, orders, agro-shop prices, and notifications in the `agrismart` database. |
| **Mongoose** | Library (ODM) connecting Node.js to MongoDB with schemas. | Defines the structure and validation rules of each collection (`project/server/models/*.js`). |
| **JWT & bcryptjs** | `bcryptjs` scrambles passwords; `jsonwebtoken` creates signed login tokens. | Keeps user passwords hashed (never saved as plain text) and lets logged-in users keep a verified session token for 1 day. |
| **Recharts** | React charting library. | Draws soil moisture, temperature, humidity, NPK, and analytics charts in `IoTDashboard.tsx` and `AnalyticsDashboard.tsx`. |
| **Framer Motion** | Animation library for React. | Powers smooth transitions, cards, and modals (e.g., `LoginModern.tsx`, `AICropAdvisor.tsx`). |
| **jsPDF & AutoTable** | Client-side PDF generator libraries. | Lets farmers click **Download Report** in `AICropAdvisor.tsx` / `pdfReports.ts` and download a PDF directly in the browser. |
| **PWA & Workbox** | Progressive Web App tooling (`vite-plugin-pwa`). | Generates a service worker (`dist/sw.js`) and manifest so AgriSmart can be installed and cache static assets/fonts for faster or offline loading. |
| **Nodemailer** | Node.js email-sending library. | Sends support inquiries over Gmail SMTP when `EMAIL_USER` / `EMAIL_PASS` are configured; otherwise records inquiries safely in MongoDB `Notification`. |
| **OpenWeatherMap & Open-Meteo** | External weather and soil APIs. | Provide forecast temperature/rainfall/humidity and `0–7 cm` volumetric soil moisture for `deriveIrrigationAdvice` in `src/utils/weather.ts`. |

---

### How the AI Chatbot Is Created (Step-by-Step & Things Used)

AgriSmart actually includes **two chat interfaces** connected to the same backend AI endpoint (`POST /api/ai`):
1. **`FloatingChatbot.tsx`** — the floating green chat button in the bottom-right corner across dashboards (calls `VITE_AI_PROXY_URL || 'http://localhost:3000/api/ai'`).
2. **`AIChat.tsx` (opened by `AIChatLauncher.tsx`)** — chat panel with **voice input** (microphone button using the browser's `SpeechRecognition` / `webkitSpeechRecognition` API in English `en-US`, Tamil `ta-IN`, or Hindi `hi-IN`).

#### Things Used to Build the AI Chatbot
- **Frontend UI:** React (`useState` for `messages`, `input`, `loading`, `isOpen`, `isListening`), Tailwind CSS, Lucide icons, and `useI18n()` (so replies match the user's selected language: `en`, `ta`, or `hi`).
- **Backend Proxy (`project/server/index.js`):** Express route `POST /api/ai` + `node-fetch` + `dotenv`. **Why a proxy?** So `GOOGLE_API_KEY` stays secret inside `project/server/.env` instead of being exposed inside browser code.
- **AI Model:** **Google Gemini API** (`gemini-2.5-flash` by default when `GOOGLE_API_KEY` is configured and `GOOGLE_MODEL_ID` is not left as `gemini-pro`), with **Google Search grounding** (`tools: [{ google_search: {} }]`) for up-to-date answers.
- **3-Layer Fallback System** (so the chatbot still replies even if the internet, API key, or backend is down):
  1. **Live Gemini AI (`gemini-ai-web-search`)** — used when backend is running and `GOOGLE_API_KEY` is valid.
  2. **Backend Knowledge Base (`local-knowledge-base`)** — regex/keyword answers inside `getEnhancedLocalResponse()` in `project/server/index.js` when the Gemini API key is missing or fails.
  3. **Browser Offline Responder** — `getLocalResponse()` (in `FloatingChatbot.tsx`) / `localResponder()` (in `AIChat.tsx`) when the backend server cannot be reached.

#### Message Flow Diagram
```mermaid
flowchart LR
    U["User types or speaks question"] --> UI["FloatingChatbot.tsx or AIChat.tsx"]
    UI -->|"POST /api/ai (prompt, messages, locale)"| API["Express Backend (project/server/index.js)"]
    API --> KW{"Agriculture keyword check"}
    KW -->|"Not agriculture"| REJ["Reply: agriculture questions only"]
    KW -->|"Valid topic"| GEM{"GOOGLE_API_KEY configured?"}
    GEM -->|"Yes"| GAPI["Google Gemini API (gemini-2.5-flash + google_search)"]
    GAPI -->|"Success"| RES["Send AI reply to React UI"]
    GAPI -->|"Error / timeout"| KB["Backend local knowledge base (regex rules)"]
    GEM -->|"No key"| KB
    KB --> RES
    UI -->|"Backend offline / error"| OFF["Browser offline fallback responder"]
    OFF --> SHOW["Render message bubble in chat"]
    RES --> SHOW
```

#### Step-by-Step Lifecycle of One Chat Message
1. **User input:** User types a question (or speaks via `SpeechRecognition` in `AIChat.tsx`). React appends `{ role: 'user', text }` to the `messages` state and sets `loading = true`.
2. **HTTP request:** Frontend sends a JSON `POST` request to `/api/ai` containing `{ prompt, messages, locale }`.
3. **Topic filter:** `isAgricultureOrDashboardRelated()` checks 40+ keywords (`crop`, `soil`, `rice`, `fertilizer`, `pest`, `weather`, etc.) to keep the bot focused on farming and dashboard help.
4. **Prompt building:** Express wraps the question with an agricultural-advisor `systemInstruction` asking for measurements, timing, best practices, and replying in English, Tamil, or Hindi.
5. **AI generation (or fallback):** Express calls the Gemini REST endpoint (`temperature: 0.7`, `topK: 40`, `topP: 0.95`, `maxOutputTokens: 1024`) with `google_search` enabled; if unavailable, it falls back cleanly to `getEnhancedLocalResponse()`.
6. **UI display:** React receives `{ reply, source }`, adds the assistant bubble to `messages`, clears the loading spinner, and tags web-grounded answers (`✨ Powered by AI with web search`).

### How the Other "AI" Features Are Built (Quick Comparison)
- **AI Crop Advisor / Agri Intelligence (`AICropAdvisor.tsx`)** — Combines **real data + rules**: fetches the farmer's registered lands from MongoDB (`/api/lands`), calculates crop age, current stage, and checkable step-by-step tasks using `src/utils/cropGuide.ts`, combines live/fallback weather & Open-Meteo soil moisture using `src/utils/weather.ts`, and exports reports with `jsPDF`.
- **Agri Doctor (`SmartCropDoctor.tsx`)** — Uses `cropGuide.ts` for registered-crop care steps, browser **Web Speech API (`speechSynthesis`)** to read steps aloud (`en-IN`), and a **simulated** photo-upload disease scan workflow (it picks from preset disease entries in `DISEASES` rather than running a trained CNN image model).
- **AI Helper (`AIHelper.tsx`)** — Helper widget on the login screen that suggests user roles and fills demo credentials.
- **Smart Irrigation (`SmartIrrigationControl.tsx`)** — Demo threshold automation loop (`moisture < 30%` turns irrigation ON; `> 80%` turns it OFF).

---

## 1. Projects & Sub-Projects Used

The workspace is structured as a multi-part full-stack web application inside `project/`:

| Sub-Project / Module | Path | Purpose |
| --- | --- | --- |
| **AgriSmart Frontend (SPA + PWA)** | `project/src/` | React + TypeScript + Vite web application with Progressive Web App (PWA) offline support via `vite-plugin-pwa` and Workbox. |
| **AgriSmart Backend API (`agri-ai-proxy`)** | `project/server/` | Express + Mongoose REST API (`server/index.js`) connecting to MongoDB (`agrismart`). Handles auth, user profiles, lands, jobs, worker applications, workers, orders, agro-shops, notifications, AI advisory proxying, and support email delivery/logging. |
| **Vercel Serverless Adapter** | `project/api/index.js` | Thin wrapper that re-exports the Express `app` from `project/server/index.js` for serverless deployment. |
| **Deployment Configs** | `vercel.json`, `project/vercel.json`, `.github/workflows/static.yml` | Static build & routing configs for Vercel (`@vercel/static-build`) and a GitHub Pages static deployment workflow. |
| **Automated Test Suite** | `project/src/utils/export.test.ts` | Vitest unit tests (CSV export helper). |

### Functional Portals / Role-Based Modules (`project/src/App.tsx`)

The frontend serves 5 role-based portals plus shared utility pages using React Router lazy-loaded routes and `ProtectedRoute`:

1. **Farm Owner Portal (`/farm-owner`, `/farmer-profile-setup`, `/crop-advisor`)**
   - `FarmOwnerDashboard.tsx`: Dashboard, My Land management, Posted Jobs & applicant review, Find Workers, Resource Sharing, Marketplace, Agro Shops, Farmer-to-Farmer connection feed, Notifications, and embedded Agri Intelligence.
   - `AICropAdvisor.tsx`: Registered planted-crop detection, interactive planting-to-harvest step-by-step care roadmap, live weather & soil-moisture irrigation guidance, saved advice history, and PDF report export.
   - `SmartCropDoctor.tsx`: Registered-crop care steps with text-to-speech (`speechSynthesis`) read-aloud and a guided photo-upload disease checker workflow.
   - `IoTDashboard.tsx`, `SmartIrrigationControl.tsx`, `SmartWaterManager.tsx`: Simulated sensor telemetry charts (moisture, temperature, humidity, NPK), automated zone irrigation controls, and well/motor monitoring.
2. **Farm Worker Portal (`/farm-worker`, `/profile-completion`)**
   - `FarmWorkerDashboard.tsx`: Job search & skill filtering, job application flow, shift management, incoming offers, and profile/community tabs.
3. **Buyer Portal (`/buyer`)**
   - `BuyerDashboard.tsx` & `Marketplace.tsx`: Product browsing, category mapping, cart/order wizard, delivery address confirmation, and review management.
4. **Equipment Renter Portal (`/renter`)**
   - `RenterDashboard.tsx` & `ResourceSharing.tsx`: Equipment/resource listing modal, booking requests with date-overlap validation, incoming request approval, urgent alerts, and CSV export.
5. **Admin Portal (`/admin`, `/admin-login`)**
   - `AdminDashboard.tsx`: Platform stats, user/order/job management, role filtering, and support message review.
6. **Shared / Utility Pages**
   - `AnalyticsDashboard.tsx`, `DataManagement.tsx`, `CropsPage.tsx`, `FarmDocsPage.tsx`, `FeaturesDashboard.tsx`, `SupportPage.tsx`, `FloatingChatbot.tsx`, `AIChat.tsx`.

### Database Collections / Mongoose Models (`project/server/models/`)

- `User.js` (auth credentials & role, linked to profile)
- `UserProfile.js` (separate personal profile data)
- `Land.js` (registered farm plots, crops, coordinates, soil/irrigation types, planted dates)
- `Job.js` (farm jobs & embedded `applicants` subdocuments)
- `Worker.js` (worker directory)
- `Order.js` (marketplace orders)
- `AgroShop.js` (agro-input shops & dynamic `productPrices`)
- `Notification.js` (user/admin alerts and recorded support inquiries)

---

## 2. Algorithms, AI & Decision Logic Used

Below is an accurate breakdown of the real algorithms, AI integrations, heuristics, and simulated modules in the codebase.

### A. Generative AI Advisory with Web Search Grounding
- **Where:** `project/server/index.js` (`POST /api/ai`)
- **How it works:**
  1. Validates input with a **domain-guard keyword filter** (`isAgricultureOrDashboardRelated`) checking 40+ agriculture/platform keywords before calling the LLM.
  2. Constructs a locale-aware system prompt (English, Tamil, or Hindi).
  3. Calls the **Google Gemini REST API** (`gemini-2.5-flash` by default when `GOOGLE_API_KEY` is configured and `GOOGLE_MODEL_ID` is not left as `gemini-pro`) with **Google Search grounding** (`tools: [{ google_search: {} }]`).
  4. Sampling parameters: `temperature: 0.7`, `topK: 40`, `topP: 0.95`, `maxOutputTokens: 1024`.
- **Fallback Algorithm (`getEnhancedLocalResponse`):**
  - If no API key is configured or the remote API call fails, the server executes a **regex/rule-based knowledge-base lookup** matching crop and intent patterns (e.g., `/rice|paddy/i` + `/disease|blast|blight/i`, `/fertilizer|npk/i`, `/wheat/i`, `/pest|disease/i`) and returns structured agronomic recommendations.

### B. Crop Growth-Stage Progression & Care-Step Scheduling Algorithm
- **Where:** `project/src/utils/cropGuide.ts` (`getRegisteredCropTimeline`)
- **How it works:**
  1. Maps the farmer's registered crop name to a structured crop profile (`Rice`, `Cotton`, `Wheat`, `Corn`, `Sugarcane`, `Soybean`, `Tomato`, `Potato`, `Onion`, `Chili`), or dynamically builds a generic profile for custom crops.
  2. Computes **elapsed crop age** in days:
     `daysSincePlanting = max(0, floor((now - plantedDate) / 86_400_000))`
  3. Computes **growth stage** from normalized duration ratio (`ratio = daysSincePlanting / totalDays`):
     - `ratio < 0.18` → `sowing`
     - `0.18 <= ratio < 0.52` → `growing`
     - `0.52 <= ratio < 0.80` → `flowering`
     - `ratio >= 0.80` → `harvest`
     *(Falls back to the plot's registered stage if no valid planting date exists.)*
  4. Classifies every roadmap step as `completed`, `current`, or `upcoming` by comparing `daysSincePlanting` against `[dayStart, dayEnd]` (guaranteeing at least one `current` step).
  5. Computes **clamped progress percentage** (`min(100, max(5, round(ratio * 100)))`) and `daysRemaining = max(0, totalDays - daysSincePlanting)`.
  6. Generates **rule-based soil and irrigation guidance** based on `soilType` (`clay`, `sandy`, balanced) and `irrigationType` (`drip`, `sprinkler`, flood/other).

### C. Rule-Based Smart Irrigation Heuristic
- **Where:** `project/src/utils/weather.ts` (`deriveIrrigationAdvice`)
- **Inputs:** Live temperature, humidity, wind speed, 7-day forecast (`OpenWeatherMap One Call`), and volumetric soil moisture `0–7 cm` (`Open-Meteo` `soil_moisture_0_to_7cm_mean`).
- **Decision rules:**
  - Looks ahead 48 hours (`daily.slice(0, 2)`), summing `rainfallMm` and checking if any day has precipitation probability `pop >= 0.6`.
  - Flags `lowMoisture` when `soilMoistureVolumetric !== null && soilMoistureVolumetric < 0.25` m³/m³.
  - `(highPop || totalRain >= 5) && !lowMoisture` → **Defer irrigation**.
  - `lowMoisture && totalRain < 5` → **Irrigate within 24 hours** (crop-specific depth recommendation for rice vs other crops).
  - Otherwise → **No immediate irrigation needed**.

### D. Automated Irrigation Hysteresis Control Loop
- **Where:** `project/src/components/SmartIrrigationControl.tsx`
- **How it works:** Runs a periodic threshold-based **hysteresis feedback loop** (checked every 5 seconds for demo purposes):
  - When `autoMode` is ON and `moisture < 30%`, switches zone status to `active` and logs an alert notification.
  - When `status === 'active'` and `moisture > 80%`, switches back to `idle` (preventing rapid ON/OFF oscillation).
  - Separate 1-second simulation tick ramps moisture up (`+5%/s`, capped at `100%`) while active or decays slowly (`-0.1%/s`, floored at `10%`) while idle.

### E. Date & Booking Interval Overlap Detection
- **Where:** `project/src/components/ResourceSharing.tsx` (`handleRequestResource`) and `project/src/components/RenterDashboard.tsx`
- **Algorithm:** Classic closed-interval overlap test before accepting/creating bookings:
  `(newStart <= existingEnd) && (newEnd >= existingStart)` (ignoring `rejected` requests).
- Exact-date worker offer/shift conflict checks are also implemented in `FarmOwnerDashboard.tsx` and `FarmWorkerDashboard.tsx`.

### F. Security & Authentication Algorithms
- **Where:** `project/server/index.js` (`/api/auth/register`, `/api/auth/login`)
- **Password hashing:** Salted **bcrypt** hashing via `bcryptjs` (`bcrypt.genSalt(10)` + `bcrypt.hash` / `bcrypt.compare`).
- **Session tokens:** Stateless **JWT** (`jsonwebtoken`) signed with `JWT_SECRET` and 1-day expiry (`expiresIn: '1d'`).

### G. Parsing, Caching, Export & Browser APIs
- **Custom YAML key-value parser** (`project/src/utils/i18n.tsx`): Bundles `en.yml`, `hi.yml`, and `ta.yml` at build time via Vite `?raw` imports and parses them synchronously in memory (with fallback to English keys).
- **PWA caching strategy** (`project/vite.config.ts`): Workbox **precache** for static bundle assets (`js, css, html, ico, png, svg, woff, woff2`) and **`CacheFirst`** runtime caching (max 10 entries, 1-year expiry) for Google Fonts.
- **Voice Input & Output (Web Speech API):**
  - Speech-to-text in `AIChat.tsx` via `SpeechRecognition` / `webkitSpeechRecognition`.
  - Text-to-speech read-aloud in `SmartCropDoctor.tsx` via `window.speechSynthesis` (`en-IN`, rate `0.9`).
- **Geolocation:** Browser `navigator.geolocation.getCurrentPosition` in `AICropAdvisor.tsx`, `FarmerProfileSetup.tsx`, and `FarmOwnerDashboard.tsx` to localize weather/soil queries.
- **Report generation:** Client-side PDF export (`jsPDF` + `jspdf-autotable`) and CSV export (`src/utils/export.ts`).

### Important Note on Simulated / Demo Logic
To keep documentation accurate, these features are **currently simulated in the browser** rather than running trained ML models or live hardware sensors:
- **Agri Doctor photo scan (`SmartCropDoctor.tsx`):** Displays multi-step scanning progress and selects a disease diagnosis from crop-specific preset dictionaries (`DISEASES[cropKey]`) using `Math.random()`. No TensorFlow/PyTorch/CNN image-classification model is bundled in this repository.
- **IoT Sensors & Water Motor (`IoTDashboard.tsx`, `SmartWaterManager.tsx`):** Generates time-series telemetry (`moisture`, `temperature`, `humidity`, `N`, `P`, `K`, well water level, motor temp) using seeded/random simulation loops (`auto` or `manual` mode with jitter) rather than physical MQTT/hardware streams.
- **Weather Fallback (`src/utils/weather.ts`):** When `VITE_OWM_API_KEY` is not set or the OpenWeatherMap request fails, fallback weather metrics (`28°C`, `60%`, `8 km/h`, synthetic 7-day rainfall/POP array) are used while still attempting the live Open-Meteo soil-moisture fetch.

---

## 3. Technology Stack Used

### Frontend (`project/package.json`)
- **Core:** React `18.3.1`, TypeScript `5.5.3`, Vite `5.4.2`, React Router DOM `7.8.0`
- **Styling & UI:** Tailwind CSS `3.4.1`, PostCSS `8.4.35`, Autoprefixer `10.4.18`, Lucide React `0.344.0`, React Icons `5.5.0`
- **Motion & Visualizations:** Framer Motion `12.23.25`, Lottie React `2.4.0`, Recharts `3.5.1`
- **Forms & Validation:** React Hook Form `7.68.0`, `@hookform/resolvers` `5.2.2`, Zod `4.2.1`
- **Notifications, PDFs & Client Email:** `react-hot-toast` `2.6.0`, `jspdf` `3.0.4`, `jspdf-autotable` `5.0.2`, `@emailjs/browser` `4.4.1`
- **Internationalization (i18n):** Custom synchronous YAML bundle loader supporting English (`en`), Hindi (`hi`), and Tamil (`ta`)
- **PWA / Offline:** `vite-plugin-pwa` `1.2.0` (Workbox `generateSW`)

### Backend (`project/server/package.json`)
- **Runtime & Framework:** Node.js + Express `4.21.2` (`project/server/package.json`) *(note: root `project/package.json` also lists Express `5.2.1`)*
- **Database & ODM:** MongoDB (`mongodb://127.0.0.1:27017/agrismart` default) + Mongoose `9.1.2` (`9.1.3` in `project/package.json`)
- **Auth & Security:** `bcryptjs` `3.0.3`, `jsonwebtoken` `9.0.3`, `cors` `2.8.5`, `dotenv` `16.6.1`
- **HTTP & Email:** `node-fetch` `2.7.0`, `nodemailer` `7.0.11` (Gmail SMTP when configured; otherwise records inquiries in MongoDB `Notification`)

### External APIs & Services
- **Google Gemini API (`gemini-2.5-flash`)** with `google_search` grounding (AI Crop Advisor / chatbot backend proxy)
- **OpenWeatherMap One Call API** (weather & 7-day forecast; requires `VITE_OWM_API_KEY`)
- **Open-Meteo Soil API** (`soil_moisture_0_to_7cm_mean`; free, no API key required)
- **Browser APIs:** Geolocation, Web Speech API (`SpeechRecognition`, `speechSynthesis`), `localStorage`, `FileReader`

### Build, Testing, Code Quality & Deployment
- **Build Optimization:** Vite manual chunk splitting (`react-vendor`, `ui-vendor`, `form-vendor`, `chart-vendor`, `pdf-vendor`, `email-vendor`) + Terser minification (`drop_console`, `drop_debugger`)
- **Testing:** Vitest `1.0.0` (`npm test` → `vitest run`)
- **Linting & Formatting:** ESLint `9.9.1`, `typescript-eslint` `8.3.0`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, Prettier `3.7.4`
- **Hosting Configs:** Vercel (`vercel.json`, `project/vercel.json`, `project/api/index.js`) and GitHub Pages (`.github/workflows/static.yml`)

---

## 4. Complete File-by-File Guide (`What Is What` in This Project)

### Repository Root (`final mini project 2/`)
- **`Explain.md`** — This documentation file explaining the project structure, algorithms, stack, and files.
- **`vercel.json`** — Root Vercel deployment configuration pointing build/output to `project/dist` with SPA fallback routing to `/project/dist/index.html`.
- **`package-lock.json`** — Root lockfile artifact.
- **`.github/workflows/static.yml`** — GitHub Actions workflow that deploys the repo as a static site to GitHub Pages on pushes to `main`.
- **`project/`** — The actual AgriSmart full-stack application workspace (frontend + backend).

### `project/` Root Files & Folders
- **`package.json` / `package-lock.json`** — Frontend dependencies and npm scripts (`dev`, `build`, `test`, `lint`, `format`, `preview`).
- **`vite.config.ts`** — Vite bundler config, PWA/Workbox setup (`vite-plugin-pwa`), manual vendor chunk splitting, Terser minification, and `/api` dev proxy (`http://localhost:3000`).
- **`tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json`** — TypeScript compiler configs (`tsconfig.app.json` checks `src/`; root `tsconfig.json` uses project references).
- **`tailwind.config.js` / `postcss.config.js`** — Tailwind CSS and PostCSS configuration.
- **`eslint.config.js` / `.prettierrc`** — ESLint 9 flat config (ignores `dist`, `dist - Copy`, `node_modules`, `node_modules - Copy`, `PRICE_UPDATE_ENDPOINT.js`) and Prettier formatting rules.
- **`index.html`** — HTML entry point that mounts the React app.
- **`vercel.json`** — Project-level Vercel config building `dist/` with SPA fallback routing.
- **`.env` / `.env.development.example` / `.env.production.example`** — Frontend environment variables (e.g., `VITE_OWM_API_KEY`, `VITE_API_BASE_URL`).
- **`.gitignore`** — Git ignore rules for dependencies, builds, and environment files.
- **`system_architecture.jpg` / `data_flow_diagram.jpg`** — Project architecture and data-flow diagram images.
- **`dist/`** — Generated production build output (including `sw.js` and Workbox service worker).
- **`node_modules/`** — Installed frontend npm packages.
- **`.bolt/` / `.vercel/`** — Local tooling/deployment metadata folders.
- **Backup / copy folders (`dist - Copy/`, `node_modules - Copy/`, `.bolt - Copy/`)** — Duplicate backup copies left in the workspace; not used by the active app.
- **Legacy reference snippet files (not executed by the app):**
  - `EXACT_CODE_TO_ADD.txt` — Saved snippet notes for adding code into `LoginModern.tsx`.
  - `EXACT_FIX_CODE.txt` — Saved snippet notes for fixing Crops and Support buttons.
  - `SUPPORT_INTEGRATION_CODE.txt` — Saved snippet notes for copying support integration into `LoginModern.tsx`.
  - `PRICE_UPDATE_ENDPOINT.js` — Reference snippet for the agro-shop price update endpoint (already implemented in `server/index.js`).

### `project/api/` (Serverless Adapter)
- **`index.js`** — Vercel Serverless Function entry point that re-exports the Express app from `../server/index`.

### `project/public/` (Static Assets)
- **`logo.png`** — Main AgriSmart logo image served at `/logo.png`.
- **`assets/logo-en.svg`, `assets/logo-hi.svg`, `assets/logo-ta.svg`** — Localized SVG logos for English, Hindi, and Tamil.

### `project/server/` (Backend API)
- **`index.js`** — Main Express server (port `3000`): CORS, JSON parsing, `/api/health`, demo data seeding, Auth (`/api/auth/register`, `/api/auth/login`), Profiles (`/api/user/profile/:userId`), Lands CRUD, Workers, Jobs & Applications, AgroShops & price updates (`/api/agroshops/:id/prices`), Notifications (`/api/notifications`, read/read-all), Admin delete routes, AI advisory proxy (`POST /api/ai` using Gemini + fallback knowledge base), and support email handler (`POST /api/send-support-email`).
- **`db.js`** — Mongoose connection helper (`MONGODB_URI`, defaulting to `mongodb://127.0.0.1:27017/agrismart`).
- **`package.json` / `package-lock.json`** — Backend (`agri-ai-proxy`) dependencies and `npm start` script.
- **`.env` / `.env.example`** — Server environment variables (`GOOGLE_API_KEY`, `GOOGLE_MODEL_ID`, `JWT_SECRET`, `MONGODB_URI`, optional `EMAIL_USER` / `EMAIL_PASS`). *(Never commit real `.env` secrets.)*
- **`models/` (Mongoose Schemas):**
  - `User.js` — Login credentials (`email`, hashed `password`, `role`, `profileId`).
  - `UserProfile.js` — Separate personal profile details linked to `User`.
  - `Land.js` — Registered farm plots (owner `userId`, crop, acreage, location, coordinates, planted date, growth stage, soil/irrigation types).
  - `Job.js` — Farm job postings and embedded `applicants` (`WorkerApplicationSchema`) with status (`pending`/`accepted`/`rejected`).
  - `Worker.js` — Farm worker directory profiles.
  - `Order.js` — Marketplace orders.
  - `AgroShop.js` — Agro-input shops and `productPrices` array.
  - `Notification.js` — User/admin notifications and fallback-recorded support inquiries.

### `project/src/` (Frontend Root, Hooks & Translations)
- **`main.tsx`** — React root entry point mounting `<App />` inside providers.
- **`App.tsx`** — Route definitions, lazy-loaded pages, `Suspense`, `DevErrorBoundary`, and `ProtectedRoute` role guards.
- **`index.css`** — Global Tailwind directives, theme styles, animations, and `.custom-scrollbar` rules.
- **`vite-env.d.ts`** — Vite TypeScript environment type declarations.
- **`hooks/useApi.ts`** — React hooks wrapping `src/utils/api.ts` (workers, jobs, lands, agro-shops, analytics, CRUD actions).
- **`hooks/useResourceApi.ts`** — Generic fetch/loading/error hook wrapping `src/utils/resourceApi.ts`.
- **`i18n/en.yml`, `i18n/hi.yml`, `i18n/ta.yml`** — English, Hindi, and Tamil translation dictionaries bundled synchronously via Vite `?raw` imports.

### `project/src/components/` (All 49 UI Components)

#### Auth, Routing & Landing
- **`LoginModern.tsx`** — Primary modern login/registration page with animated UI, role tabs, and one-click demo logins (`farmer@demo.com`, `worker@demo.com`, `buyer@demo.com`, `renter@demo.com`).
- **`Login.tsx`** — Legacy login component (superseded by `LoginModern.tsx`).
- **`LoginRemoved.tsx`** — Redirect stub replacing an older deleted Login page so old imports do not break.
- **`AdminLogin.tsx`** — Dedicated login page for administrators (`/admin-login`).
- **`LandingPage.tsx`** — Hero/marketing landing screen component.
- **`ProtectedRoute.tsx`** — Route guard checking auth session and optional allowed `roles`.
- **`FarmerProfileSetup.tsx`** — Onboarding form for farmers (farm location, geolocation, acreage, planted crops).
- **`ProfileCompletion.tsx`** — Onboarding profile form for workers, buyers, and renters.
- **`DevErrorBoundary.tsx`** — React error boundary catching runtime crashes with a fallback UI.

#### Role Dashboards
- **`FarmOwnerDashboard.tsx`** — Main farmer workspace with sidebar navigation, dashboard stats, My Land CRUD, Posted Jobs & applicant modal, Find Workers, Resource Sharing, Marketplace, Agro Shops, Farmer-to-Farmer connection feed, Notifications, and embedded Agri Intelligence (`AICropAdvisor`).
- **`FarmWorkerDashboard.tsx`** — Worker workspace for browsing/filtering jobs by skill, applying, managing shifts, viewing offers, profile, and community.
- **`BuyerDashboard.tsx`** — Buyer marketplace workspace with Sandhai market/commodity browsing, category filtering, order wizard, delivery confirmation, and reviews.
- **`RenterDashboard.tsx`** — Equipment owner/renter workspace for listing machinery, viewing/handling rental requests with overlap checks, and revenue view.
- **`AdminDashboard.tsx`** — Admin console for platform metrics, role-filtered users, orders, jobs, deletions, and support inquiries.
- **`AnalyticsDashboard.tsx`** — Charts and calculated farm/marketplace analytics using Recharts (`/analytics`).
- **`FeaturesDashboard.tsx`** — Tabbed hub grouping utility features (`/features`).

#### AI, Crop Care, Weather & IoT
- **`AICropAdvisor.tsx`** — "Agri Intelligence" module showing registered planted crops, planting-to-harvest step-by-step care roadmap (checkable steps, age/progress bar), live weather & soil-moisture irrigation guidance, saved advice modal, and PDF export.
- **`SmartCropDoctor.tsx`** — "Agri Doctor" module showing registered crops, a **What To Do Next (Care Steps)** view with `speechSynthesis` read-aloud, and a simulated photo disease-scan flow.
- **`AIChat.tsx`** — Interactive AI chat panel with voice input (`SpeechRecognition` / `webkitSpeechRecognition`) and local/backend responses.
- **`AIChatLauncher.tsx`** — Launcher button wrapper that opens `AIChat`.
- **`FloatingChatbot.tsx`** — Floating bottom-right chat widget calling `/api/ai` on the backend.
- **`AIHelper.tsx`** — Login-page assistant helper that suggests roles or fills demo accounts.
- **`IoTDashboard.tsx`** — Monitoring/control view with simulated live charts for soil moisture, temperature, humidity, and NPK levels per registered land.
- **`SmartIrrigationControl.tsx`** — Multi-zone irrigation dashboard with a `< 30%` / `> 80%` threshold hysteresis automation loop.
- **`SmartWaterManager.tsx`** — Simulated well water-level gauge, inflow/capacity stats, and motor temperature monitor.
- **`WeatherWidget.tsx`** — Compact weather card widget.

#### Marketplace, Resources, Tracking & Docs
- **`Marketplace.tsx`** — Product catalog component with search, category filter, and cart/order actions.
- **`ResourceSharing.tsx`** — Equipment/tool sharing hub: browse/filter resources, **List Resource** modal, booking requests with date-overlap validation, urgent alerts, and CSV export.
- **`CropPriceTracker.tsx`** — Live-style simulated market price board for major crops (Rice, Wheat, Cotton, Sugarcane, Corn, Soybean).
- **`CropsPage.tsx`** — Browseable encyclopedia/directory of crops by category (`/crops`).
- **`CropsShowcase.tsx`** — Auto-rotating showcase carousel of featured crops.
- **`FarmDocsPage.tsx`** — Farming guides and documentation reference page (`/farm-docs`).
- **`ExpenseTracker.tsx`** — Local farm expense tracker (`localStorage` key `agrismart_expenses`).
- **`InventoryManagement.tsx`** — Farm supply/inventory manager (`localStorage` key `agrismart_inventory`).
- **`ActivityTimeline.tsx`** — Chronological activity log (`localStorage` key `agrismart_activity`).
- **`DataManagement.tsx`** — Import/export management page (`/data-management`).
- **`DataBackup.tsx`** — Backup/restore utility exporting selected `localStorage` keys.
- **`DemoPaymentModal.tsx`** — Simulated bank/wallet payment checkout modal for marketplace orders.
- **`SupportPage.tsx`** — Standalone Help & Support page (`/support`).
- **`SupportModal.tsx`** — Modal form that validates email input and submits inquiries to `/api/send-support-email`.

#### Shared / Reusable UI Helpers
- **`Icon.tsx`** — Dynamic icon wrapper resolving `lucide-react` icons by string name.
- **`LanguageSelector.tsx`** — Dropdown switcher for English, Hindi, and Tamil locales.
- **`ThemeToggle.tsx`** — Light/dark theme hook (`useTheme`) and toggle button persisted in `localStorage`.
- **`Toast.tsx`** — Custom `useToast` hook and `ToastContainer` component.
- **`ToastProvider.tsx`** — Global `react-hot-toast` `<Toaster />` wrapper mounted in `App.tsx`.
- **`SearchFilter.tsx`** — Reusable search, category, price-range, and sort filter bar.
- **`ConfirmDialog.tsx`** — Reusable confirmation modal dialog.
- **`LoadingSpinner.tsx`** — Configurable loading spinner (`sm`, `md`, `lg`).
- **`ErrorMessage.tsx`** — Reusable inline error banner with optional retry action.

### `project/src/utils/` (All 20 Utilities & Logic Modules)
- **`api.ts`** — Typed HTTP client (`VITE_API_BASE_URL` / `/api`) for workers, jobs, applications, lands, agro-shops, notifications, and analytics.
- **`auth.ts`** — Session management (`agri_auth_session`, `agri_users`, `currentUserId`), role types (`farmer`, `worker`, `buyer`, `renter`, `admin`), login/register, and logout helpers.
- **`cropGuide.ts`** — Crop profiles (10 crops + custom builder), stage advice, and `getRegisteredCropTimeline` algorithm for day counts, growth stages, progress %, step status, and soil/irrigation tips.
- **`weather.ts`** — `fetchLiveWeather` (OpenWeatherMap + Open-Meteo soil moisture + fallback) and `deriveIrrigationAdvice` heuristic.
- **`i18n.tsx`** — `I18nProvider`, `useI18n` hook, and synchronous YAML bundle parser for `en`, `hi`, `ta`.
- **`resourceApi.ts`** — Resource sharing types and API/client helpers for resources, requests, and alerts.
- **`export.ts`** — `arrayToCSV` and `downloadCSV` browser download helpers.
- **`export.test.ts`** — Vitest unit test verifying `arrayToCSV`.
- **`pdfReports.ts`** — Client-side PDF report generation helpers using `jsPDF` and `jspdf-autotable`.
- **`dataImportExport.ts`** — JSON backup/restore data utilities (`BackupData`).
- **`landManagement.ts`** — Local land CRUD helpers (`getAllLands`, `getLandsByFarmer`, `createLand`, etc.).
- **`jobManagement.ts`** — Local job CRUD helpers (`getAllJobs`, `getJobsByFarmer`, `createJob`, etc.).
- **`equipmentManagement.ts`** — Equipment and rental request types/helpers.
- **`productManagement.ts`** — Marketplace product types and CRUD helpers.
- **`orderManagement.ts`** — Cart/order items, wishlist, saved addresses, and order status helpers.
- **`productReviews.ts`** — Product review storage and ratings summary helpers.
- **`earningsTracker.ts`** — Worker earnings tracking, totals, and monthly summary helpers.
- **`profileManagement.ts`** — Worker profile and certification helpers.
- **`notifications.ts`** — Client-side notification service helper.
- **`logger.ts`** — Centralized logging utility.

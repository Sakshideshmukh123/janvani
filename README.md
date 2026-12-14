# CivicSense – AI-Powered Civic Grievance Intelligence Platform

**Problem statement:** PS 05 – Civic Grievance Classifier & Triage Assistant

CivicSense lets citizens report local problems in **मराठी, हिन्दी or English**, by typing or speaking. It understands each complaint, routes it to one of five municipal departments, assigns an explainable priority (P1/P2/P3), extracts location details without inventing any, flags likely duplicates, and issues a trackable receipt. Municipal administrators get a dashboard, an issue map, a status workflow, duplicate merging, escalation alerts and analytics.

The AI layer is never a single point of failure. Gemini is used when an API key is configured. A deterministic multilingual rule engine is always available, and it also cross-checks Gemini's safety assessment.

---

## Contents

1. [Quick start](#quick-start)
2. [Demo credentials](#demo-credentials)
3. [Suggested live demo](#suggested-live-demo-5-minutes)
4. [Problem-statement coverage](#problem-statement-coverage)
5. [Signature features](#signature-features)
6. [How the AI works](#how-the-ai-works)
7. [Architecture](#architecture)
8. [API reference](#api-reference)
9. [Data model](#data-model)
10. [Testing](#testing)
11. [Configuration](#configuration)
12. [Security](#security)
13. [Known limitations](#known-limitations)

---

## Quick start

**Requirements:** Node.js 20+ and MongoDB 6+ running locally (or a MongoDB Atlas URI).

```bash
# 1. Install dependencies for both apps
npm run install:all

# 2. Configure environment files
cp server/.env.example server/.env          # then set JWT_SECRET (and optionally GEMINI_API_KEY)
cp client/.env.example client/.env.local    # dev-only demo login helpers

# 3. Load demo data (development only; refuses to run when NODE_ENV=production)
npm run seed

# 4. Start the API (port 5000) and the web app (port 5173) in two terminals
npm run dev:server
npm run dev:client
```

Open **http://localhost:5173**. Vite proxies `/api` and `/uploads` to the API, so no CORS setup is needed in development.

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

To use Gemini, set `GEMINI_API_KEY` in `server/.env` and restart the API. Without a key, the app runs fully on the local engine, and every analysis says which engine produced it.

---

## Demo credentials

These accounts are created by `npm run seed` (development only). Passwords come from `server/.env` (`SEED_ADMIN_PASSWORD`, `SEED_CITIZEN_PASSWORD`). The values below are the defaults from `.env.example`; change them for any shared deployment.

| Role | Email | Default password |
|---|---|---|
| Administrator | `admin@civicsense.dev` | `Admin@12345` |
| Citizen (Marathi) | `citizen@civicsense.dev` | `Citizen@12345` |
| Citizen (Hindi) | `rahul@civicsense.dev` | `Citizen@12345` |
| Citizen (English) | `meera@civicsense.dev` | `Citizen@12345` |

In development, the login page shows **Fill in** buttons for these accounts when `client/.env.local` defines them. Nothing is hardcoded in the source.

The seed creates **5 demo complaints**, kept small so the demo stays easy to follow:

| ID | Language | Problem | Shows |
|---|---|---|---|
| CS-YYYY-00001 | Hindi | Pothole that caused an accident, Kondhwa | P1 safety case, full workflow to *Resolved* |
| CS-YYYY-00002 | Marathi | Garbage pile near the market, Kasba Peth | start of an area cluster |
| CS-YYYY-00003 | English | Live wires near a school gate, Hadapsar | P1 safety override, overdue → **escalation** |
| CS-YYYY-00004 | Marathi | Burst water pipeline, Kothrud | *In progress*; a duplicate match for the live Kothrud demo below |
| CS-YYYY-00005 | Hindi | Garbage near the same market, Kasba Peth | **suspected duplicate** of 00002, completes the Kasba Peth **cluster** |

IDs restart at 00001 when the database has no real complaints. Every seeded record is stored with `isDemo: true` and shows a **Demo** badge (a dashed marker on the map). Demo coordinates are approximate locality centres, never real citizen locations.

---

## Suggested live demo (5 minutes)

1. **Landing page**: switch the language to मराठी. The whole interface changes.
2. Log in as the **citizen** and go to **तक्रार नोंदवा** (Report an issue).
3. Choose **मराठी** and type, or use **बोला** (speak), or click the example:
   `पाण्याची पाईपलाईन फुटली आहे आणि रस्त्यावर पाणी वाहत आहे.`
   Enter locality `Kothrud`, optionally pin a location, then click **Analyze**.
4. The **analysis page** shows:
   - Department *Water Supply & Sewerage*, category *Water Pipeline Leakage*, language *Marathi*.
   - The original text with the decisive words highlighted.
   - A point-by-point **priority breakdown** (category base, severity "फुटली / वाहत", similar reports nearby).
   - The warning **"Similar complaint already exists in this area"**, listing the seeded Kothrud report.
   - What information is missing (for example, how long the problem has existed).
5. Submit to get the **receipt**: complaint ID, department, priority, status, and an expected resolution window labelled as an estimate.
6. Contrast with a safety case: `Live electric wires are hanging near a school.` → **P1**, with "high safety risk → critical regardless of score".
7. Log in as the **admin**:
   - **Overview**: summary, escalation watch (overdue P1/P2), community clusters, weekly trend, department and priority charts.
   - **Complaint detail**: move the status through the workflow, reassign the department, **merge** the new complaint into the earlier one (it then follows the primary's status), or keep it separate.
   - **Issue map**: red/orange/green markers by priority, cluster circles, and a demo-data toggle.
   - **Departments**: performance per department; deactivating one sends new complaints to manual review.
   - **Analytics**: the full **priority matrix** with all weights and thresholds.

---

## Problem-statement coverage

| Requirement | Where it lives |
|---|---|
| Citizen registration/login, admin login, JWT, bcrypt, role-based routes | `server/src/controllers/auth.controller.js`, `middleware/auth.js`; public registration always creates citizens |
| Complaint in Marathi / Hindi / English, photo, locality, landmark, optional coordinates | `client/src/pages/citizen/ReportIssue.jsx`, `POST /api/complaints` |
| Voice input | `client/src/components/complaint/VoiceInput.jsx` (Web Speech API, `mr-IN` / `hi-IN` / `en-IN`) |
| Category, department, description, locality, landmark, duration, urgency, safety risk, suggested action | `server/src/services/ai/` |
| Five departments | `server/src/config/departments.js` |
| P1 / P2 / P3 with reasons | `server/src/services/ai/priorityEngine.js`, `config/priorityRules.js` |
| Structured JSON from the LLM, validated on the backend | `services/ai/geminiProvider.js` (response schema + Zod validation) |
| Never invent locations or facts | Locality, landmark, duration and evidence phrases are kept only if they literally appear in the text; otherwise `null` |
| Deterministic fallback | `services/ai/keywordEngine.js`, always available |
| Duplicate detection; admin decides whether to merge or keep | `services/duplicate.service.js`, merge/keep in `complaint.service.js` |
| Receipt with ID, department, priority, date, status, expected timeframe (not an SLA) | `client/src/pages/citizen/ReceiptPage.jsx` |
| Admin dashboard with cards, 4 charts, recent table, search and filters | `client/src/pages/admin/AdminDashboard.jsx` |
| Leaflet / OpenStreetMap map, coloured markers, popups, demo data distinguished | `client/src/pages/admin/AdminMap.jsx` |
| Workflow Submitted → Under Review → Assigned → In Progress → Resolved / Rejected, timestamped history | `config/constants.js` (`STATUS_TRANSITIONS`), `complaint.service.js` |
| Bilingual (trilingual) citizen experience; original text never changed | `client/src/i18n/{en,mr,hi}.js`; AI explanations rendered from structured data in the reader's language |
| Seed data, demo accounts | `server/src/seed/` |

---

## Signature features

**A. Voice-to-Complaint.** Speech is transcribed in the browser in the selected language and appended to the description. The complaint is stored with `inputMode: "voice"`, and admins see a *Voice* tag.

**B. Community issue clustering.** Open complaints with the same category in the same locality over the last 30 days are grouped into area-level clusters. They appear on the dashboard and as circles on the map.

**C. Smart escalation.** Open P1 complaints older than `ESCALATION_P1_HOURS` (default 24 h), and P2 complaints older than `ESCALATION_P2_HOURS` (default 120 h), are highlighted. The UI shows how long each has been open. This is an internal dashboard flag; the UI states that no external authority is notified.

**D. Explainable AI.** Every analysis shows:
- why this department (the phrases that matched)
- why this priority (each scoring factor and its points, the thresholds, any safety override)
- the influencing words, highlighted in the original text
- the information that is still missing
- which engine produced the result, and its confidence


**E. SMS updates (citizens and admins).** Opt-in text messages, sent only to users who have saved a mobile number and turned SMS on.
- *Citizens* get a text in their preferred language (Marathi, Hindi or English) when a complaint is received (ID, department, priority and a tracking link), when its status changes (with the admin's note), when it is assigned to a department, and when it is merged into a similar report.
- *Administrators* get an English alert for each new complaint, with a *SAFETY HAZARD* flag and a direct link. `SMS_ADMIN_NOTIFY` limits these alerts to P1, or to P1 and P2.
- Every attempt goes into a delivery log with status *sent*, *simulated*, *failed* or *sending*. Admins can see the log under **SMS alerts** and per complaint, with numbers masked.
- Messages are sent in the background, so a slow or failing SMS provider never blocks or breaks a submission or status change.
- **Development default:** `SMS_PROVIDER=console`. Messages are written to the API terminal and logged as *Simulated – not delivered*; nothing reaches a phone. Set `SMS_PROVIDER=twilio` with Twilio credentials for real delivery.

---

## How the AI works

```
complaint text ──► extractFacts()
                    ├─ Gemini (if GEMINI_API_KEY): structured JSON → Zod validation → "verbatim" filter
                    └─ Keyword engine (always): multilingual taxonomy + signal lexicons
                         └─ safety cross-check: the higher risk level of the two wins
               ──► findDuplicateCandidates()   (same category + same area, 14-day window)
               ──► computePriority()           (transparent matrix, includes similar reports)
               ──► buildAnalysis()             (department from category, summary, missing info, explanation)
```

**The LLM extracts facts. Rules make decisions.** Gemini picks a category from a fixed enum, and the department is always derived from that category. The model therefore cannot route a complaint to a department that doesn't exist, and it cannot set the priority directly.

**Nothing is invented.** Locality, landmark, duration and evidence phrases from the LLM are kept only if they appear verbatim in the complaint. The rule engine extracts landmarks only from patterns such as *near X*, *X जवळ*, *X के पास*, and recognises localities only from a known ward list.

**Unicode-robust Marathi and Hindi matching.** Text is normalised so that different keyboard spellings match: eyelash-ra (ऱ), ZWJ/ZWNJ joiners, nukta forms, chandrabindu and Devanagari digits. For example, `कचऱ्याचा` and `कचर्‍याचा` both match the stem `कचर`. Language is told apart by Marathi and Hindi function words.

**Priority matrix** (`server/src/config/priorityRules.js`, also shown on the Analytics page):

| Factor | Points |
|---|---|
| Category base | 15–40 per category (e.g. streetlight 20, garbage 30, live wire 40) |
| Safety risk | low +5, medium +20, high +45 |
| Severity ("burst", "huge", "वाहत", "बहुत बड़ा") | medium +8, high +15 |
| Sensitive location (school, hospital, children…) | +12 |
| Wide area ("entire area", "पूरे इलाके") | +10 |
| Reported duration | ≥3 days +5, ≥7 days +10 |
| Similar open reports nearby | +5 each, max +15 |

**P1** at 70+ points, or whenever safety risk is high. A single live-wire report is critical even with no other reports. **P2** at 30–69, **P3** below 30.

---

## Architecture

```
.
├── client/                      React 19 + Vite + Tailwind CSS 4
│   └── src/
│       ├── api/                 axios instance, typed endpoint helpers
│       ├── context/             Auth, Meta (reference data from /api/meta)
│       ├── i18n/                en / mr / hi dictionaries + LanguageContext
│       ├── components/
│       │   ├── ui/              Button, Field, Badges, States, Layout primitives
│       │   ├── layout/          SiteLayout, AdminLayout, guards, notifications
│       │   ├── complaint/       AnalysisPanel, HighlightedText, VoiceInput, maps, browser
│       │   └── charts/          Recharts wrappers
│       └── pages/               public/, citizen/, admin/ (admin is lazy-loaded)
└── server/                      Node.js + Express 5 + Mongoose 9
    ├── src/
    │   ├── config/              env, db, constants, departments, localities, priority rules
    │   ├── models/              User, Complaint, Department, Notification, Counter
    │   ├── middleware/          auth (JWT/roles), validate (Zod), upload, rate limits, errors
    │   ├── validators/          request schemas
    │   ├── routes/ controllers/ thin HTTP layer
    │   ├── services/
    │   │   ├── ai/              taxonomy, matcher, extractors, language detection,
    │   │   │                    keyword engine, Gemini provider, priority engine, summary
    │   │   ├── complaint.service.js   analysis pipeline, workflow, merge
    │   │   ├── duplicate.service.js   similarity scoring
    │   │   ├── escalation.service.js  overdue detection
    │   │   └── stats.service.js       dashboard, analytics, clusters
    │   └── seed/                demo data + seed script
    ├── tests/                   node:test unit + API integration tests
    └── uploads/                 complaint photos (git-ignored)
```

Design choices worth noting:
- **Single source of truth for labels.** Category and department names in all three languages come from the server (`GET /api/meta`), so the UI and the engine cannot drift apart.
- **Explanations are stored as data, not prose.** Factor codes, evidence and missing-info codes are rendered in the reader's language, so the same complaint reads naturally in Marathi for the citizen and in English for the officer.
- **The analysis preview and the submission use the same pipeline.** Results are cached for 10 minutes, so the LLM is called once per complaint.
- **The admin console is English-only and lazy-loaded.** Citizens never download the chart and map bundles.

---

## API reference

All endpoints are under `/api`. Authenticated endpoints need `Authorization: Bearer <token>`. Errors look like `{ "error": { "message": "...", "details": [{ "field", "message" }] } }`.

### Auth
| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/register` | public, rate-limited | `{ name, email, password, preferredLanguage, phone?, smsOptIn? }`; always creates a citizen. `phone` is normalised to E.164 (a bare 10-digit number gets `SMS_DEFAULT_COUNTRY_CODE`) |
| POST | `/auth/login` | public, rate-limited | `{ email, password }` → `{ token, user }` |
| GET | `/auth/me` | any user | current user |
| PATCH | `/auth/me/preferences` | any user | any of `{ preferredLanguage, phone, smsOptIn }`; `phone: ""` removes the number and turns SMS off; opting in without a number → 400 |

### Complaints
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/complaints` | citizen, rate-limited | `multipart/form-data`: `description`, `language`, `locality`, `landmark?`, `lat?`, `lng?`, `inputMode?`, `photo?` (JPEG/PNG/WebP ≤ 5 MB, magic bytes checked) → `{ complaint, duplicates }` |
| GET | `/complaints` | citizen: own / admin: all | `?page&limit&status` |
| GET | `/complaints/:id` | owner or admin | admins also get `related` complaints |
| GET | `/complaints/track/:complaintId` | owner or admin | e.g. `CS-2026-00042` (case-insensitive) |
| PATCH | `/complaints/:id/status` | admin | `{ status, note? }`; only valid transitions |
| PATCH | `/complaints/:id/department` | admin | `{ department, note? }` |
| POST | `/complaints/:id/merge` | admin | `{ parentId }`; the complaint then follows the parent's status |
| POST | `/complaints/:id/retain` | admin | marks a suspected duplicate as separate |

### AI
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/ai/analyze-complaint` | any user, rate-limited | JSON `{ description, language, locality, landmark?, lat?, lng?, hasPhoto? }` → `{ analysis, duplicates }`; nothing is stored |
| GET | `/ai/priority-rules` | public | scoring rules and category base scores |

### Administration
| Method | Path | Notes |
|---|---|---|
| GET | `/admin/dashboard` | summary, charts data, recent, escalations, clusters |
| GET | `/admin/analytics` | breakdowns by category, language, status, engine, input mode, duplicates; resolution times |
| GET | `/admin/complaints` | `?search&department&priority&status(=open)&flag(=escalated\|duplicates\|review)&sort&page&limit` |
| GET | `/admin/departments` | departments with workload and performance |
| PATCH | `/admin/departments/:id` | `{ active?, description? }` |
| GET | `/admin/map` | `?includeDemo&priority&department&status` → markers + clusters |
| GET | `/admin/clusters` | community issue clusters |
| GET | `/admin/sms` | SMS provider, admin-alert rule, number of opted-in citizens/admins |
| GET | `/admin/sms/log` | `?complaint&status&page&limit`; delivery log with masked numbers |
| POST | `/admin/sms/test` | sends a test text to the signed-in admin's number (5 per hour) |

### Other
`GET /api/health` · `GET /api/meta` (departments, categories, localities, rules) · `GET /api/notifications` · `POST /api/notifications/read-all`

---

## Data model

- **User**: `name, email (unique), password (bcrypt, select:false), role, preferredLanguage, phone (E.164, optional), smsOptIn, isDemo, timestamps`
- **Complaint**:
  - identity: `complaintId (CS-YYYY-NNNNN, unique), citizenId → User`
  - citizen input: `description` (never modified), `originalLanguage, inputMode, locality, localityKey, landmark, location (GeoJSON Point), imageUrl`
  - AI output: `translatedSummary {en, mr, hi}, problemDescription, category, department, departmentSource, priority, priorityScore, severity, safetyRisk, reportedDuration, extracted, suggestedAction {en, mr, hi}, needsManualReview, aiExplanation`
  - workflow: `status, statusHistory [{status, note, changedBy, changedByRole, at}], resolvedAt`
  - duplicates: `duplicateReferences [{complaint, complaintId, score, reasons, distanceMeters}], duplicateStatus, mergedInto`
  - `isDemo, timestamps`
  - indexes: status+priority+date, department+status+date, category+locality+date, 2dsphere location, duplicate references, mergedInto
- **Department**: `code (unique), name, description, active`
- **Notification**: `user, complaint, complaintId, type, status, department, note, read`
- **SmsLog**: `to, recipientRole, user, complaint, complaintId, type, language, body, provider, status (queued/sent/simulated/failed), providerMessageId, error, timestamps`
- **Counter**: atomic sequence for complaint IDs

---

## Testing

```bash
npm test        # from the repo root, or: cd server && npm test
```

There are **70 tests**, run with Node's built-in test runner:
- `tests/ai.test.js`: the three reference examples from the problem statement; Marathi/Hindi/English classification; spelling variants; language detection; duration, landmark and locality extraction (including "returns null when not mentioned"); missing info; the priority matrix and safety override; trilingual summaries.
- `tests/gemini.test.js`: mocked Gemini. Invented locality and duration are dropped, off-schema output is rejected, API errors fall back to the rule engine, and the model cannot lower a safety risk the rules detected.
- `tests/duplicate.test.js`: similarity scoring across languages and distance.
- `tests/api.test.js`: end-to-end over HTTP against a throwaway `civicsense_test` database (dropped afterwards). It covers:
  - auth, bcrypt hashing, role enforcement and attempts at admin self-registration
  - validation, rejection of fake images, photo and pin upload
  - duplicate detection, tracking only your own complaints
  - workflow transitions, history, merge cascade, notifications
  - department reassignment, admin filters and pagination, map data, and the inactive-department behaviour
  - SMS: phone validation and opt-in rules, a Marathi receipt text to the citizen and an alert to the opted-in admin on submission, status-change texts, no texts for citizens who haven't opted in, admin-only log and test endpoint
- `tests/sms.test.js`: phone normalisation and masking, trilingual message templates, the Twilio request (mocked `fetch`: URL, Basic auth, form fields), Twilio errors, and the delivery log recording *sent* and *failed* without throwing.

The UI was also checked end to end in Chrome with Playwright: register in Marathi, report with map pin and photo, analysis review, receipt, tracking, admin status update, merge, escalated filter, map popups, departments, analytics, and the mobile layout. The browser console stayed free of errors throughout. The SMS flow was checked the same way: register with a number in Marathi (an invalid number is rejected), receipt SMS, admin opt-in, test message, and the per-complaint message panel after a status change.

---

## Configuration

`server/.env` (see `server/.env.example`):

| Variable | Default | Purpose |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/civicsense` | database |
| `JWT_SECRET` | *required* | token signing; ≥ 32 chars enforced in production |
| `JWT_EXPIRES_IN` | `7d` | session length |
| `CORS_ORIGINS` | `http://localhost:5173` | comma-separated allowed origins |
| `GEMINI_API_KEY` | empty | enables Gemini; empty = local engine only |
| `GEMINI_MODEL` | `gemini-2.5-flash` | model id |
| `GEMINI_TIMEOUT_MS` | `10000` | after this, falls back to the local engine |
| `ESCALATION_P1_HOURS` / `ESCALATION_P2_HOURS` | `24` / `120` | escalation thresholds (0 disables) |
| `DUPLICATE_WINDOW_DAYS` / `DUPLICATE_RADIUS_METERS` | `14` / `400` | duplicate detection window and radius |
| `MAX_UPLOAD_MB` | `5` | photo size limit |
| `SEED_*` | — | demo account credentials for `npm run seed`; optional `SEED_ADMIN_PHONE` gives the demo admin a number with SMS alerts on |
| `APP_BASE_URL` | `http://localhost:5173` | web app URL used for links inside text messages |
| `SMS_PROVIDER` | `console` (`none` in production) | `twilio` delivers; `console` only logs and marks messages *simulated*; `none` disables SMS |
| `SMS_ADMIN_NOTIFY` | `all` | which new complaints text admins: `all`, `p2` (P1 + P2), `p1`, `none` |
| `SMS_DEFAULT_COUNTRY_CODE` | `+91` | prefix for numbers typed without a country code |
| `SMS_TIMEOUT_MS` | `10000` | Twilio request timeout |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` | — | required when `SMS_PROVIDER=twilio` (the server refuses to start without them) |
| `TWILIO_FROM_NUMBER` / `TWILIO_MESSAGING_SERVICE_SID` | — | sender: a Twilio number or a Messaging Service |

The priority weights and thresholds are in `server/src/config/priorityRules.js`. The categories, keywords, base scores and suggested actions are in `server/src/services/ai/taxonomy.js`.

---

## Security

- Passwords are hashed with bcrypt (12 rounds) and never returned. Login errors don't reveal whether an email exists.
- JWT authentication. Role checks on every admin route. Citizens can read only their own complaints; other people's IDs return 404.
- Every request body, query and route parameter is validated with Zod.
- Helmet headers, a CORS allow-list, a 100 kB JSON limit, and rate limits on login/registration, submission and analysis.
- Uploads: MIME allow-list, size limit, magic-byte check, random file names, served with `nosniff`.
- The Gemini key and Twilio credentials stay on the server and are never sent to the browser. Phone numbers are masked in the admin SMS log, and only opted-in users are ever texted. User search input is escaped before being used in regex queries.
- The seed script refuses to run in production. Demo credentials live only in env files, which are git-ignored.

---

## Known limitations

- Duplicate text similarity works within one language. Cross-language duplicates are caught through category plus location instead.
- The keyword engine covers common civic vocabulary for the 19 categories. Unusual wording falls back to *Needs manual review* rather than a guess. Gemini covers paraphrases better when configured.
- Voice input depends on browser support for the Web Speech API. Chrome and Edge support Marathi and Hindi; Firefox does not support speech recognition.
- In-app notifications are polled every minute. There is no email integration.
- SMS delivery is implemented for Twilio only. Other Indian gateways (MSG91, Fast2SMS and so on) would be added as another provider in `server/src/services/sms/providers.js`. A Twilio trial account can only text verified numbers, and commercial SMS to Indian numbers requires DLT template registration, which this project does not handle. Delivery receipts are not tracked: *sent* means Twilio accepted the message.
- With the default `console` provider, nothing reaches a phone; the log labels these messages *Simulated – not delivered*.
- The locality list and map centre are configured for Pune as a demo city (`server/src/config/localities.js`).

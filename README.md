# GoviRoute LK

**Team:** NodeFour
**Project:** GoviRoute LK
**Track:** Sustainability Hackathon

> A working prototype for connecting Sri Lankan farmers, agricultural quality officers, local agents, and export buyers through verified harvest listings, shared farm resources, and traceable export pools.

## 1. Project overview

GoviRoute LK is a role-based agricultural marketplace and export-coordination prototype. It combines local produce listings, QA review, equipment and labour sharing, export-lot pooling, public QR traceability, HARTI market prices, and government agricultural news in one web application.

The current platform uses a PostgreSQL-backed Express API and a React client. Features described below are implemented in code, but external service availability and a deployed production instance are not implied.

## 2. Problem statement

Smallholder farmers can face fragmented routes to buyers, limited visibility into market information, difficulty accessing farm equipment and labour, and weak evidence of how produce is graded and consolidated. Buyers and quality officers also need a clearer way to review harvest details and provenance.

These are the problems this prototype is designed to address; the project has not yet measured real-world adoption or economic outcomes.

## 3. Proposed solution

GoviRoute LK provides connected workflows for farmer harvest submission, QA grading, local agent orders, and export buyer acquisition. It adds shared-resource bookings, public export passports, HARTI market-price data, and an optional Gemini-powered government-news summarization job.

## 4. Key features by user portal

| Portal | Implemented prototype capabilities |
|---|---|
| **Farmer** | Submit harvests to the local marketplace or export hub; review harvest and contribution status; publish and manage equipment or labour resources; book resources and manage eligible bookings. |
| **QA officer** | Review pending harvests, record verified weight and moisture, assign Grade A or B, route Grade A export contributions into pooling, and route Grade B contributions to local listings. |
| **Local agent** | Browse and filter available local stock, inspect farm locations, place partial-weight orders, view orders, and complete or cancel confirmed orders. A legacy booked-listing and rating flow is also present. |
| **Exporter / foreign buyer** | View export lots, acquire eligible ready lots through the account-matched buyer pathway, enter sale and logistics values, and review calculated farmer allocations. |
| **Public home and traceability** | View published market prices and agricultural bulletins, and look up a public export passport by QR certificate code. |

Portals are protected by role-based routes and API authorization. Login requires accounts already present in the database; the app does not currently provide public account registration.

## 5. Resource sharing hub

Farmers can publish equipment or labour with a district and hourly or daily rate, edit or mark their own resources unavailable, and book available resources for a date range. The API checks booking-date validity and prevents overlapping active bookings. Eligible future bookings can be cancelled.

This is a booking prototype: it does not process rental payments or verify that a service was completed.

## 6. Export pooling and QR traceability

- QA-verified **Grade A** contributions are grouped by crop and consolidation hub. The current database-backed workflow uses a **1,000 kg default target**; reaching the target makes the lot available for acquisition.
- **Grade B** export contributions are routed into local marketplace listings.
- Acquisition supports a licensed-exporter pathway and a foreign-buyer pathway. The account role must match the selected buyer type.
- The API calculates each contribution’s weight share and net payout after the entered hub/logistics fee, then checks that the allocations reconcile to the sale values.
- A certificate code identifies each lot. The client renders it as a QR code linking to a public passport with lot, hub, QA, contribution, buyer, and calculated settlement details.

Payouts are **calculated and recorded**, not transferred. No payment gateway or bank settlement is implemented.

## 7. Google Gemini AI integration

The separate `Events/syncGovNews.js` job uses Google’s `@google/genai` SDK and the `gemini-3.5-flash-lite` model to summarize agricultural information gathered from configured Sri Lankan government websites. It requests structured JSON, filters for agriculture-related and recent or evergreen items, and stores English, Sinhala, and Tamil summaries and selected highlights in PostgreSQL.

This is a batch synchronization script, not an interactive AI feature in the portals. **Live Gemini synchronization is unverified:** a previous attempt failed because the configured API key was invalid. A valid key, network access, model availability, and database connection are needed before the job can run successfully. There is no scheduled GitHub Actions workflow for news synchronization.

## 8. Multilingual support

The client has English, Sinhala, and Tamil dictionaries and a persistent language selector. News summaries and highlights are stored in those three languages when the news sync succeeds. Some interface copy remains hard-coded or may fall back to English, so translation coverage is not yet complete.

## 9. Technology stack

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, custom CSS
- **Maps and visuals:** Leaflet, Google Maps links/embeds, `qrcode.react`, Lucide icons
- **Backend:** Node.js, Express 5
- **Database:** PostgreSQL with PostGIS and `pgcrypto`
- **Authentication:** JWT bearer tokens and Node.js Scrypt password hashing
- **Data sync:** HARTI HTML/PDF parsing with Cheerio and PDF.js; government-news parsing with Cheerio and Gemini
- **Automation:** GitHub Actions daily HARTI price-sync workflow

## 10. System architecture

```mermaid
flowchart LR
    Browser["Browser<br/>React + Vite"] -->|"REST / JSON (/api)"| API["Express API<br/>JWT + role checks"]
    API -->|"Read / write"| DB[("PostgreSQL<br/>PostGIS")]
    DB -->|"Portal data"| API
    API --> Browser

    HARTI["GitHub Actions<br/>daily HARTI price sync"] -->|"Import market prices"| DB
    News["Manual Events news-sync job<br/>government sources + Gemini"] -->|"Store summaries"| DB
```

The Vite development server proxies `/api` requests to the local Express server. The HARTI workflow is configured to run daily and can also be started manually; actual runs depend on repository secrets and a prepared database. The news job is run manually.

## 11. Repository structure

```text
GoviRoute-LK/
├── client/                     # React portals, pages, translations, and styles
├── server/                     # Express API, authentication, services, migrations, seeds
├── Events/                     # HARTI and government-news sync jobs and tests
├── shared/                     # District, hub, and sample-account data
├── .github/workflows/          # HARTI market-price sync workflow
└── schema_agri.sql             # Base PostgreSQL/PostGIS schema
```

The current server entry point is `server/server.js`, which mounts `server/routes/platformRoutes.js`. The separate `server/routes/exportHubRoutes.js` and JSON-backed `server/services/exportHubService.js` are earlier standalone prototype code and are **not mounted by the current API**.

## 12. Installation and local setup

### Prerequisites

- Node.js 24 (the version used by the GitHub Actions workflow)
- PostgreSQL with PostGIS and `pgcrypto` extensions available
- `psql` for applying the schema

### Install dependencies

Run from the repository root:

```sh
npm ci --prefix server
npm ci --prefix client
```

Install the Events dependencies if you intend to run its tests or synchronization jobs:

```sh
npm ci --prefix Events
```

### Configure and prepare the database

1. Create a PostgreSQL database and set the required variables in an untracked `server/.env` file (see [Environment variables](#13-environment-variable-requirements)).
2. Apply the base schema to that database:

   ```sh
   psql -d goviroute_lk -f schema_agri.sql
   ```

   Replace `goviroute_lk` with your local database name. The database user needs permission to create or use the required extensions.

3. Apply the application migrations:

   ```sh
   npm run migrate --prefix server
   ```

4. Optionally add demo records to a **disposable demo database**:

   ```sh
   npm run seed --prefix server
   ```

   This writes demo users and records to the configured database. Do not run it against a production database.

### Start the application

In one terminal, start the API:

```sh
npm start --prefix server
```

In another terminal, start the client:

```sh
npm run dev --prefix client
```

Open the Vite URL printed in the client terminal. The API listens on port `5000` by default; `GET /api/health` checks API/database connectivity. Demo login accounts are seeded by the demo setup; obtain their credentials securely from the team rather than committing them to this README or repository.

### Data synchronization

Market prices can be synchronized manually with:

```sh
npm run sync:market-prices --prefix Events
```

The GitHub Actions workflow also schedules this HARTI import daily at 15:00 UTC (20:30 Sri Lanka time). It requires the repository Actions secret `DATABASE_URL`, with the schema and migrations already applied.

Government news synchronization is manual:

```sh
npm run sync:gov-news --prefix Events
```

It requires `GEMINI_API_KEY` and database access. A successful live run has not been verified.

## 13. Environment variable requirements

Create `server/.env` locally and keep it out of version control. Never paste secrets into source files, commits, screenshots, logs, or public issue reports.

| Variable | Required? | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes for API, migrations, seeds, and sync jobs | PostgreSQL connection URI. Also configure it as a GitHub Actions secret for the scheduled HARTI workflow. |
| `JWT_SECRET` | Yes for the API | Server-side signing secret; the server requires at least 32 bytes. Use a unique random value. |
| `GEMINI_API_KEY` | Only for Gemini news synchronization | Server-side Google AI API key. It is not needed to use the core portals. |
| `PORT` | No | API port; defaults to `5000`. |
| `CLIENT_ORIGIN` | Only when hosting the client separately | Allowed client origin for server CORS. Localhost origins are allowed by the development default. |
| `VITE_API_URL` | Only when the client uses a separately hosted API | Client build-time API base URL; defaults to `/api`. Do not put secrets in `VITE_*` variables because they are exposed to the browser. |

The application loads local server configuration from `server/.env` (and falls back to a repository-root `.env`). Do not commit either file.

## 14. Testing instructions

Run the Events automated tests:

```sh
npm test --prefix Events
```

The Events suite passed **12 tests** during local testing. These cover synchronization parsing and validation logic; they do not prove that the live HARTI or Gemini services are currently reachable.

Build and lint the client:

```sh
npm run build --prefix client
npm run lint --prefix client
```

There is currently no server test suite configured: `server/package.json` has a placeholder test script that exits with an error.

## 15. Sustainability impact

The prototype is intended to support sustainability by making local supply more visible, enabling shared access to equipment and labour, and helping smallholder contributions aggregate into export-sized lots. QA records and QR passports are designed to improve provenance information, while market prices and agricultural bulletins can help users make more informed decisions.

These are intended benefits, not measured outcomes. The project has not yet evaluated changes in farmer income, food loss, emissions, resource utilization, or market access.

## 16. Current limitations and future improvements

- No payment processing or actual farmer payout settlement.
- Live Gemini news synchronization has not been verified; the previous attempt failed due to an invalid API key.
- Government-news synchronization is manual and depends on third-party websites, model availability, and API quota.
- The scheduled HARTI workflow requires valid Actions secrets and a prepared target database; its ongoing production operation is not asserted here.
- Translation coverage is incomplete, and generated Sinhala/Tamil summaries should be reviewed by fluent speakers.
- Login accounts must be provisioned; there is no public registration, password reset, or multi-factor authentication.
- No production deployment, end-to-end user acceptance test, or measured sustainability evaluation is included.
- Legacy standalone export-hub code remains in the repository and is not part of the current mounted API.

Potential next steps include validating integrations in a managed environment, adding real payment and notification workflows, improving account recovery and security controls, completing localization, and measuring sustainability outcomes with pilot users.

## 17. Demo video

**Demo video:** [Add hackathon demo video link]

## 18. Team members

- [Add team member name] — [role]
- [Add team member name] — [role]
- [Add team member name] — [role]
- [Add team member name] — [role]

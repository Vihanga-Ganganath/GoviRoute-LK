# GoviRoute LK

## Run the PostgreSQL platform

The four role portals use the Express API on port 5000. Set `DATABASE_URL` in `server/.env` to your Supabase PostgreSQL URI. For an IPv4-only machine, copy the project’s Session pooler URI from Supabase Connect. The API reads the secret server-side. Email and password sign-in uses PostgreSQL accounts. Set a random server-only `JWT_SECRET` of at least 32 bytes in `server/.env` (generate one with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`). Sessions expire after eight hours.

For an existing database with the nine tables in `schema_agri.sql`, run the following from the repository root. The migrations add local inspection fields, a nullable password hash with case-insensitive unique login emails, and the HARTI market-bulletin source URL. On a fresh database, apply `schema_agri.sql` first.

```sh
npm ci --prefix server
npm run migrate --prefix server
npm start --prefix server
```

In a second terminal, start the frontend.

```sh
npm ci --prefix client
npm run dev --prefix client
```

For the published testing credentials on `/login`, run `npm run seed:auth --prefix server` against your demo database. Existing passwords are preserved.

Use `npm run seed --prefix server` on a demo database to add example actors, harvests, lots, equipment, market prices and a sample bulletin. The sample market prices are from HARTI's [9 Dec 2026 daily bulletin](https://www.harti.gov.lk/assets/pdf/food_price/daily/eng/2026/December/Vegetable%20Pricenew%20ex1%282026.12.09%29.pdf). Daily HARTI price sync is configured in GitHub Actions for 20:30 Sri Lanka time, with a manual trigger. Add the PostgreSQL URI as the repository Actions secret `DATABASE_URL`; apply the schema and migrations before enabling it. Bookings, ratings and payouts are created by portal actions. `GET /api/health` checks database connectivity. Vite proxies `/api` to Express. To host the client separately, set `VITE_API_URL` at build time and `CLIENT_ORIGIN` on the server.

## Full test dataset

Run `npm run seed:test --prefix server` against a migrated test database. It inserts a separate set of stable fixture IDs in one transaction and prints inserted, fixture, and total row counts after commit. Repeating the command preserves edits made while testing. Completed examples populate every column; pending inspections and unsold lots leave future events empty.

Sign in with one of the following addresses and the test password `GoviFixture2026!`. These accounts belong to the test dataset.

| Portal | Test email |
| --- | --- |
| Farmer | mala@fixtures.goviroute.example |
| QA officer | ishara@fixtures.goviroute.example |
| Local agent | farhan@fixtures.goviroute.example |
| Exporter | dilani@fixtures.goviroute.example |
| Foreign buyer | mei@fixtures.goviroute.example |

Try `/trace/GOVI-TEST-GALLE-CINNAMON-6` before and after acquiring the ready lot. The Kandy nutmeg lot starts at 950 kg with a 50 kg submission awaiting QA. The other five settled lots provide both buyer pathways and paid or calculated payouts.

## Original export-hub prototype reference

The following notes document the earlier standalone implementation. The PostgreSQL setup above is the entry point for the current platform.


A modular, hackathon-ready implementation of the **Export Hub Model** for Sri Lankan agri-logistics (Black Pepper, Cinnamon, Cloves, Nutmeg). It connects smallholder farmers, regional Agriculture/QA officers, public consolidation hubs, and licensed exporters / foreign buyers with automated **1,000 kg pooling**, **QR traceability**, and **transparent payout splitting**.

---

## 1. Core 4-Step Workflow

1. **Step 1 — Farmer Crop Registration (`PENDING_QA`)**  
   Smallholder farmers register storable crops (`crop_type`, `estimated_weight_kg`, `district`, `hub_name`). Submissions start as `PENDING_QA`.
2. **Step 2 — QA Verification & Grading (`VERIFIED`)**  
   A regional Agriculture / QA Officer inspects the harvest, records `actual_weight_kg`, moisture %, and assigns `Grade A` or `Grade B`:
   - **Grade A** → Routed to the **Export Hub Consolidation Pool**.
   - **Grade B** → Routed to **Local Distribution** via a pluggable integration adapter (`server/adapters/integrationHooks.js`).
3. **Step 3 — Consolidation Hub & 1,000 kg Auto-Pooling (`READY_FOR_SALE`)**  
   Verified Grade A stock of the same crop in a hub accumulates toward `EXPORT_LOT_TARGET_KG` (default `1000` kg). As soon as `current_weight_kg >= 1000`, the lot automatically transitions to `READY_FOR_SALE` and generates a unique `qr_code_token`.
4. **Step 4 — Buyer Paths & Transparent Payout Split**  
   A `READY_FOR_SALE` lot can be sold/assigned via two paths:
   - **Path A: Licensed Exporter** (`SOLD_TO_EXPORTER`)
   - **Path B: Direct Foreign Buyer** covering shipping/freight (`DIRECT_FOREIGN_EXPORT`)  
   The system deducts `hub_and_logistics_fee_lkr` from `total_sale_amount_lkr` and computes each farmer's `weight_share_pct` and `farmer_payout_lkr` proportionally.
5. **QR Traceability View (`/trace/:qrToken`)**  
   Live traceability passport displaying hub info, QA officer verification, contributing farmers & weights, payout ledger, and buyer/export status.

---

## 2. Project Structure & Integration Hooks

```text
GoviRoute-LK/
├── schema_agri.sql                        # Full multi-module platform SQL schema
├── server/
│   ├── server.js                          # Express entry point (mounts /api/export-hub)
│   ├── constants/exportHubEnums.js        # Shared status enums, hubs, crops, target kg
│   ├── adapters/integrationHooks.js       # Pluggable hooks for teammates' modules
│   ├── services/
│   │   ├── exportHubStore.js              # Standalone JSON-backed store (zero-setup demo)
│   │   └── exportHubService.js            # Core workflow, auto-pooling & payout split logic
│   ├── routes/exportHubRoutes.js          # REST API endpoints
│   └── db/
│       ├── export_hub_schema.sql          # Standalone PostgreSQL schema for Export Hub
│       ├── seed_export_hub.sql            # SQL seed data (farmers, QA, buyers)
│       └── seed.js                        # CLI seed script for local demo store
└── client/
    └── src/
        ├── App.jsx                        # Dashboard + /trace/:qrToken route
        ├── services/exportHubApi.js       # Frontend API client
        └── components/
            ├── HarvestIntakeForm.jsx      # Step 1 UI
            ├── QaVerificationPanel.jsx    # Step 2 UI
            ├── ExportContainerCard.jsx    # Step 3 & 4 UI (1,000 kg pool + Buyer Paths + Payouts)
            └── VerifyExportPage.jsx       # QR Traceability Passport UI
```

### Integrating with Other Team Modules
- **Local Marketplace / Distribution:** Replace `routeGradeBToLocalMarketplace()` in `server/adapters/integrationHooks.js` with an HTTP call or shared DB insert into `crop_listings`.
- **Auth / User Management:** Replace `resolveUserProfile()` in `server/adapters/integrationHooks.js` with your team's auth/user service lookup.
- **Notifications / AI News:** Subscribe inside `emitExportHubEvent()` (`LOT_READY_FOR_SALE`, `LOT_SOLD_AND_PAYOUT_SPLIT`).

---

## 3. Running Locally (Out of the Box)

### Option A: Zero-Setup Hackathon Demo (Built-in JSON Store)

1. **Seed sample Sri Lankan data** (Matale Black Pepper at 850/1000 kg, Galle Cinnamon at 1,050/1000 kg `READY_FOR_SALE`):
   ```bash
   cd server
   npm install
   npm run seed
   npm start
   ```
   The backend runs on `http://localhost:5000`.

2. **Start the React + Vite frontend**:
   ```bash
   cd client
   npm install
   npm run dev
   ```
   Open `http://localhost:5173`.

### Option B: PostgreSQL Migration & Seed
```bash
psql -U postgres -d goviroute_lk -f server/db/export_hub_schema.sql
psql -U postgres -d goviroute_lk -f server/db/seed_export_hub.sql
```

---

## 4. End-to-End Hackathon Demo Flow

1. Open **3 & 4. Export Hub Lots**: Notice **Matale Black Pepper** is at **850 / 1,000 kg** (`COLLECTING`), and **Galle Cinnamon** is at **1,050 / 1,000 kg** (`READY_FOR_SALE` with QR code `GOVI-EXP-GAL-CINN-2026A1`).
2. Go to **2. QA Inspection**: There is a pre-seeded `PENDING_QA` submission of **220 kg Black Pepper** in Matale. Click **Verify & Route (Grade A)**.
   - Matale Black Pepper automatically crosses 1,000 kg (`1,070 kg`), flips to `READY_FOR_SALE`, and generates a live **QR Code**.
3. Go to **1. Farmer Intake**: Register a new harvest (e.g. `100 kg Cloves`), then verify it as **Grade B** in Step 2 to demonstrate the **Local Distribution** routing hook.
4. On any `READY_FOR_SALE` lot, click **Step 4: Assign Buyer & Calculate Payout Split**, choose **Licensed Exporter** or **Direct Foreign Buyer (Freight Covered)**, enter sale amount & hub fee, and inspect the exact per-farmer payout split.
5. Click **Open Passport** on any QR badge (or visit `/trace/GOVI-EXP-GAL-CINN-2026A1`) to view the **QR Traceability Passport**.

---

## 5. REST API Reference (`/api/export-hub`)

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/meta` | Hubs, crops, farmers, QA officers, buyers, status enums |
| `GET` | `/submissions` | List farmer crop submissions |
| `POST` | `/submissions` | Step 1: Register crop (`PENDING_QA`) |
| `PATCH` | `/submissions/:id/verify` | Step 2 & 3: QA verify, route Grade B local or pool Grade A |
| `GET` | `/lots` | List Export Hub lots with contributions & payout splits |
| `POST` | `/lots/:lotId/sell` | Step 4: Assign buyer (`LICENSED_EXPORTER` / `FOREIGN_BUYER`) & split payouts |
| `GET` | `/trace/:qrToken` | QR Traceability Passport data |
| `POST` | `/demo/reset` | Reset store to initial Sri Lankan seed data |

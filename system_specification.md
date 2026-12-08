# 🌾 GoviRoute LK — කෘෂි වෙළඳපොළ සහ අපනයන සැපයුම් ඩිජිටල්කරණ පද්ධතිය
## සම්පූර්ණ පද්ධති සැලසුම් ලේඛනය (4-Module Architecture & Integration Guide)

---

### 1. පද්ධතියේ සමස්ත දැක්ම සහ තාක්ෂණික පසුබිම (Tech Stack)

මෙම පද්ධතිය කුඩා පරිමාණ ගොවීන්, රාජ්‍ය තත්ත්ව පරීක්ෂකවරුන් (QA Officers), දේශීය වෙළඳ නියෝජිතයන් (Agents), සහ අපනයන සමාගම්/විදේශ ගැනුම්කරුවන් එකම ඩිජිටල් ජාලයකට සම්බන්ධ කරයි.

* **Frontend:** React (Vite) + Tailwind CSS + Leaflet.js (Live Map) + Multilingual (`SI` / `TA` / `EN`)
* **Backend:** Node.js + Express.js (REST APIs)
* **Database:** PostgreSQL + PostGIS (Supabase Cloud)
* **AI & External Services:** Google Gemini API (පුවත් සාරාංශකරණය), QR Code Generator

---

### 2. පද්ධතියේ ප්‍රධාන පාර්ශවකරුවන් (User Roles)

1. **`FARMER` (ගොවීන්):** දේශීය වෙළඳපොළට සහ අපනයන මධ්‍යස්ථානවලට අස්වැන්න ඇතුළත් කිරීම, උපකරණ සහ ශ්‍රමිකයන් කුලියට ගැනීම/දීම.
2. **`QA_OFFICER` (තත්ත්ව පරීක්ෂකවරු):** වගාවන් සහ අස්වැන්න පරීක්ෂා කර `Grade A` හෝ `Grade B` ලබා දීම, Export Hub තොග තහවුරු කිරීම.
3. **`AGENT` (දේශීය වෙළඳ නියෝජිතයන්):** සජීවී සිතියම (Live Map) හරහා දේශීය අස්වැන්න වෙන් කර (Book & Lock) මිලදී ගැනීම.
4. **`EXPORTER` / `FOREIGN_BUYER` (අපනයන සමාගම් සහ විදේශ ගැනුම්කරුවන්):** 1,000 kg සම්පූර්ණ වූ Grade A අපනයන තොග (Export Lots) මිලදී ගැනීම සහ QR Traceability පරීක්ෂා කිරීම.
5. **`ADMIN` (පරිපාලක):** සමස්ත පද්ධතිය, මිල දර්ශක සහ පුවත් යාවත්කාලීන පාලනය.

---

### 3. පද්ධතියේ ප්‍රධාන කොටස් 4 (The 4 Core Modules)

කණ්ඩායමේ වැඩ පහසු වීම සඳහා පද්ධතිය එකිනෙකට සම්බන්ධ වන ප්‍රධාන මොඩියුල 4කට වෙන් කර ඇත:

---

#### 📦 මොඩියුලය 1: දේශීය වෙළඳපොළ සහ සජීවී සිතියම (Local Crop Marketplace & Live Map)
* **අරමුණ:** ගොවීන්ගේ අස්වැන්න QA තහවුරුවෙන් පසු Live Map එකක පෙන්වා, වෙළඳ නියෝජිතයන්ට (Agents) Double-Booking නොවන පරිදි වෙන් කර ගැනීමට සැලැස්වීම.
* **ක්‍රියාවලිය:**
  1. ගොවියා තම අස්වැන්න (`crop_type`, `quantity_kg`, `unit_price_lkr`, `GPS location`) පද්ධතියට දමයි (`status = 'PENDING_QA'`).
  2. QA නිලධාරියා පරීක්ෂා කර `Grade A` හෝ `Grade B` දුන් පසු `status = 'AVAILABLE'` වී Live Map එකේ Green Pin එකක් ලෙස දිස්වේ.
  3. Agent කෙනෙක් තොගය Book කළ සැණින් Database Row-Level Lock (`SELECT ... FOR UPDATE`) මගින් එය `BOOKED` ලෙස අගුළු වැටේ (Lock). ගනුදෙනුව අවසන් වූ පසු `SOLD` වේ.
* **අදාළ Database වගු:** `users`, `crop_listings`, `user_ratings`
* **ප්‍රධාන API Endpoints:**
  * `POST /api/crops` — ගොවියා නව තොගයක් ඇතුළත් කිරීම
  * `PATCH /api/crops/:id/grade` — QA නිලධාරියා Grade A/B ලබා දීම
  * `GET /api/crops/map` — සිතියමට අවශ්‍ය `AVAILABLE` සහ `BOOKED` තොග ලබා ගැනීම
  * `POST /api/crops/:id/book` — Atomic Lock මගින් තොගය Book කිරීම

---

#### 🚢 මොඩියුලය 2: රාජ්‍ය-පෞද්ගලික අපනයන ඒකාබද්ධ මධ්‍යස්ථානය (Public-Private Export Hub Model)
* **අරමුණ:** කුඩා පරිමාණ ගොවීන්ගේ Grade A අපනයන බෝග (ගම්මිරිස්, කුරුඳු ආදිය) රාජ්‍ය/පොදු Hub එකක 1,000 kg දක්වා එක්රැස් කර, QR Traceability සහතිකයක් සමඟ අපනයනකරුවන්ට හෝ විදේශ ගැනුම්කරුවන්ට විකිණීම.
* **ක්‍රියාවලිය:**
  1. **Farmer Intake:** ගොවියා අපනයන බෝගය Hub එකට ලියාපදිංචි කරයි (`PENDING_QA`).
  2. **QA Verification:** QA නිලධාරියා සැබෑ බර සහ තෙතමනය (Moisture %) පරීක්ෂා කර `Grade A` ලෙස තහවුරු කරයි (`POOLED`). (`Grade B` නම් දේශීය වෙළඳපොළට යොමු කෙරේ).
  3. **1,000 kg Auto-Pooling & QR:** එකම බෝගයේ Grade A තොග **1,000 kg** සම්පූර්ණ වූ සැණින් Lot එක ස්වයංක්‍රීයව `READY_FOR_SALE` බවට පත් වී අනන්‍ය `qr_certificate_code` එකක් ජනනය වේ.
  4. **Buyer Sale & Transparent Payout Split:** බලපත්‍රලත් අපනයනකරුවෙකුට (`SOLD_TO_EXPORTER`) හෝ නැව්ගත කිරීම දරන විදේශ ගැනුම්කරුවෙකුට (`DIRECT_FOREIGN_EXPORT`) විකුණූ පසු, Hub ගාස්තු අඩු කර එක් එක් ගොවියාගේ කිලෝ ගණනට අනුව ලැබෙන මුදල (`net_payout_lkr`) ස්වයංක්‍රීයව ගණනය වේ.
* **අදාළ Database වගු:** `users`, `export_hub_lots`, `export_lot_contributions`
* **ප්‍රධාන API Endpoints:**
  * `POST /api/export-hub/submissions` — ගොවියා අපනයන අස්වැන්න ලියාපදිංචි කිරීම
  * `PATCH /api/export-hub/submissions/:id/verify` — QA පරීක්ෂාව සහ 1,000 kg Auto-Pooling
  * `GET /api/export-hub/lots` — Hub Lots සහ Progress පෙන්වීම
  * `POST /api/export-hub/lots/:id/sell` — Exporter/Foreign Buyer වෙත විකිණීම සහ Payout Split ගණනය
  * `GET /api/export-hub/trace/:qrCode` — මහජන/ගැනුම්කරු QR Traceability පිටුව

---

#### 🚜 මොඩියුලය 3: කෘෂි සම්පත් සහ ශ්‍රම බලකා හුවමාරු මධ්‍යස්ථානය (Agri-Resource Sharing Hub)
* **අරමුණ:** ගොවීන්ට අවශ්‍ය ට්‍රැක්ටර්, අස්වනු නෙළන යන්ත්‍ර (Equipment) සහ අස්වනු නෙළන කාලයට අවශ්‍ය කම්කරු කණ්ඩායම් (Labour) පහසුවෙන් කුලියට වෙන් කර ගැනීමට අවස්ථාව සැලසීම.
* **ක්‍රියාවලිය:**
  1. යන්ත්‍ර හිමියන් හෝ කම්කරු කණ්ඩායම් තම සේවාවන් (`EQUIPMENT` / `LABOUR`), ප්‍රදේශය, සහ පැයක/දිනක ගාස්තුව (`rate_lkr`, `rate_unit`) ලැයිස්තුගත කරයි.
  2. ගොවීන් තම දිස්ත්‍රික්කයට අදාළ සම්පත් සොයා දින වකවානු (`start_date`, `end_date`) අනුව වෙන් කර ගනී.
  3. සේවාව අවසන් වූ පසු දෙපාර්ශවයටම 5-Star Ratings ලබා දිය හැකිය.
* **අදාළ Database වගු:** `users`, `agri_resources`, `resource_bookings`, `user_ratings`
* **ප්‍රධාන API Endpoints:**
  * `GET /api/resources` — දිස්ත්‍රික්කය සහ වර්ගය අනුව උපකරණ/ශ්‍රමිකයන් සෙවීම
  * `POST /api/resources` — නව උපකරණයක් හෝ ශ්‍රම සේවාවක් එකතු කිරීම
  * `POST /api/resources/:id/book` — දින ගණන අනුව ගාස්තුව ගණනය කර වෙන් කිරීම
  * `PATCH /api/resource-bookings/:id/status` — වෙන් කිරීම තහවුරු කිරීම (`CONFIRMED` / `COMPLETED`)

---

#### 🤖 මොඩියුලය 4: AI රජයේ කෘෂි පුවත් සාරාංශකරණය සහ වෙළඳපොළ මිල දර්ශකය (AI Gov News & Market Intelligence)
* **අරමුණ:** කෘෂිකර්ම දෙපාර්තමේන්තුවේ නිවේදන/පුවත් AI මගින් සරල සිංහල, දෙමළ සහ ඉංග්‍රීසි භාෂාවලින් සාරාංශ කර පෙන්වීම සහ දඹුල්ල/පෑලියගොඩ දෛනික තොග මිල ගණන් ලබා දීම.
* **ක්‍රියාවලිය:**
  1. Web Scraper එක මගින් රජයේ කෘෂිකර්ම වෙබ් අඩවිවල නව නිවේදන ලබා ගනී.
  2. **Google Gemini API** මගින් එම නිවේදන ගොවීන්ට පහසුවෙන් තේරුම් ගත හැකි ලෙස `SI`, `TA`, `EN` භාෂා 3න්ම සාරාංශ (`ai_summaries` JSONB) කර Database එකේ සුරකියි.
  3. දඹුල්ල සහ පෑලියගොඩ ආර්ථික මධ්‍යස්ථානවල දෛනික අවම සහ උපරිම තොග මිල ගණන් (`market_prices`) Dashboard Widget එකක් ලෙස පෙන්වයි.
* **අදාළ Database වගු:** `gov_agri_news`, `market_prices`
* **ප්‍රධාන API Endpoints:**
  * `GET /api/news` — භාෂාව අනුව AI සාරාංශ කළ කෘෂි පුවත් ලබා ගැනීම
  * `POST /api/news/sync` — නව පුවත් Scrape කර Gemini AI හරහා Summarize කිරීම
  * `GET /api/market-prices` — දෛනික ආර්ථික මධ්‍යස්ථාන තොග මිල ගණන් ලබා ගැනීම

---

### 4. කණ්ඩායමේ සාමාජිකයන් 4 දෙනා අතර වැඩ බෙදා ගැනීම (Team Integration Rules)

සියලුම දෙනා එකම **Supabase PostgreSQL Database** එක (`full_schema.sql`) භාවිත කරන බැවින් අවසානයේ පද්ධතිය එකට එකතු කිරීම (Merge) ඉතා පහසුය:

1. **පොදු `users` වගුව භාවිත කිරීම:** සෑම මොඩියුලයක්ම පරිශීලකයන් හඳුනා ගැනීමට `users` වගුවේ ඇති `user_id` (UUID) සහ `role` අගයන් පමණක් භාවිත කළ යුතුය.
2. **Backend API Route Prefixes වෙන් කිරීම:**
   * සාමාජික 1 (Marketplace): `/api/crops/...`
   * සාමාජික 2 (Export Hub): `/api/export-hub/...`
   * සාමාජික 3 (Resource Sharing): `/api/resources/...`
   * සාමාජික 4 (AI News & Prices): `/api/news/...` සහ `/api/market-prices/...`
3. **Role-Based Frontend Navigation:** ප්‍රධාන Header එකේ ඇති **Actor / Role Switcher** (`Farmer`, `QA Officer`, `Agent`, `Exporter / Foreign Buyer`) හරහා එක් එක් පරිශීලකයාට අදාළ මොඩියුල පමණක් පැහැදිලිව දිස්වන ලෙස UI එක සකස් කළ යුතුය.
# CDA event-news sync

The sync reads `DATABASE_URL` and `GEMINI_API_KEY` from `server/.env`, downloads
posters from the CDA news page, summarizes them in English, Sinhala, and Tamil,
and inserts new items into the existing `gov_agri_news` table.

From the repository root, install the server dependencies and the sync tool:

```powershell
npm ci --prefix server
npm ci --prefix Events
```

Then run the importer:

```powershell
npm run sync:cda --prefix Events
```

The existing public Gov Agri News section loads its content from
`gov_agri_news`. Use `listGovAgriNews.sql` to inspect imported items.

# Government agriculture news sync

The generic sync checks the official page URLs in `govNewsSources.json`.
Add or remove URLs in that list; no per-site importer code is needed. It reads
`DATABASE_URL` and `GEMINI_API_KEY` from `server/.env`, ignores content not
confirmed as agriculture-related, and saves dated news published within the last three months.
The age check uses the publication date, not an event date or deadline.
Training listings must be directly related to agriculture, and a course start
date is never treated as its publication date.
Ongoing evergreen programs are retained separately. The public news feed
applies the same three-month limit to existing dated records. Summaries are
concise in English, Sinhala, and Tamil, with essential details highlighted.

From the repository root, install the server dependencies and the sync tool:

```powershell
npm ci --prefix server
npm ci --prefix Events
```

Then run the importer:

```powershell
npm run sync:gov-news --prefix Events
```

`npm run sync:cda --prefix Events` remains as a compatibility alias.
Run focused importer tests with:

```powershell
npm test --prefix Events
```

The existing public Gov Agri News section loads its content from
`gov_agri_news`. Use `listGovAgriNews.sql` to inspect imported items.

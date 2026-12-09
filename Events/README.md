# Government agriculture news sync

The sync reads `DATABASE_URL` and `GEMINI_API_KEY` from `server/.env`, imports
CDA poster announcements with English, Sinhala, and Tamil summaries, and adds
the NCRTC cinnamon training-program page as an evergreen item without an event
date. Both sources are saved to the existing `gov_agri_news` table with their
official source links.

From the repository root, install the server dependencies and the sync tool:

```powershell
npm ci --prefix server
npm ci --prefix Events
```

Then run the importer:

```powershell
npm run sync:gov-news --prefix Events
```

`npm run sync:cda --prefix Events` remains available as a compatibility alias.

The existing public Gov Agri News section loads its content from
`gov_agri_news`. Use `listGovAgriNews.sql` to inspect imported items.

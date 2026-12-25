# Campus Print Queue: Vue app (week 12, extra practice)

```bash
npm install
npm run dev     # http://localhost:5173 (start the API first)
npm test
```

`src/live.ts` opens the stream (`EventSource`) and keeps the Pinia store `src/stores/jobs.ts` up to date.
The API address comes from `VITE_API_URL` (default `http://localhost:3000`).

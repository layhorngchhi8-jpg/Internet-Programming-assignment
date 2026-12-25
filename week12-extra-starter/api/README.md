# Campus Print Queue API (week 12, extra practice)

A NestJS API that takes print jobs, answers at once with **202 Accepted**, and prints them later in a
**background worker** (one printer, one job at a time, retries after a paper jam with exponential backoff).
Every change is pushed to the browsers over **Server-Sent Events**. A **scheduled job** (`@Cron`) removes
old finished jobs. No database and no Docker: the jobs live in memory.

```bash
npm install
cp .env.example .env      # optional: every setting has a default
npm run start:dev         # http://localhost:3000
curl -N http://localhost:3000/jobs/stream     # in a second terminal: watch the stream
npm test                  # unit tests (worker, cleanup, store)
npm run test:e2e          # HTTP and stream tests on a real port
```

- `src/jobs/`: everything. Read `print-job.ts` first, then `jobs.store.ts`.
- `docs/api-contract.md`: the routes and the stream messages. `requests.http`: requests to try.
- The printer is pretend (`printer.ts`): `PAGE_MS` per page, a paper jam with probability `JAM_RATE`.

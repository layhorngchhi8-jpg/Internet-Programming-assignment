# Week 12 extra practice: Campus Print Queue (starter)

A small app, separate from Campus Events: students send print jobs, one pretend printer prints them in
the background, and every open page shows the progress live.

- `api/`: NestJS 12. No database and no Docker: the jobs live in memory.
- `web/`: Vue 3 + Pinia.

Needs Node 24 LTS.

```bash
cd api && npm install && npm run start:dev     # http://localhost:3000
cd web && npm install && npm run dev           # http://localhost:5173 (second terminal)
```

The TODOs are in five files. Follow the handout, part by part:

| Part | File |
| --- | --- |
| A, B | `api/src/jobs/jobs.controller.ts` (create), `api/src/jobs/print-worker.ts` |
| C | `api/src/jobs/job-events.ts`, `api/src/jobs/jobs.controller.ts` (stream) |
| D | `web/src/live.ts` |
| E | `api/src/jobs/cleanup.service.ts` |
| F (stretch) | `api/src/jobs/jobs.controller.ts` (cancel) |

At the start, 11 of 16 API unit tests, 8 of 9 API e2e tests and 4 of 23 web tests fail. When you are
done, everything is green.

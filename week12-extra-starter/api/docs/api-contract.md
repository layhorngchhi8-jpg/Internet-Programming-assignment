# Campus Print Queue API

Base URL: `http://localhost:3000`. No login: this app is about background work and live updates.

## A print job

```json
{
  "id": 1,
  "fileName": "lecture-notes.pdf",
  "pages": 6,
  "printed": 2,
  "status": "printing",
  "attempts": 1,
  "error": null,
  "createdAt": "2026-12-01T10:00:00.000Z",
  "finishedAt": null,
  "version": 4
}
```

| status | meaning |
| --- | --- |
| `queued` | waiting for the printer |
| `printing` | being printed; `printed` pages are done |
| `retrying` | the paper jammed (`error`); the worker waits, then goes on from that page |
| `done` | all pages printed; `finishedAt` is set |
| `failed` | jammed `MAX_ATTEMPTS` times; `finishedAt` is set |

`version` goes up by 1 on every change. A client keeps the copy with the highest version.

## Routes

| Method and path | Body | Answer |
| --- | --- | --- |
| `POST /jobs` | `{ "fileName": string 1–80, "pages": int 1–50 }` | **202** the queued job, header `Location: /jobs/<id>`; 400 if not valid |
| `GET /jobs` | | 200 all jobs, newest first |
| `GET /jobs/:id` | | 200 the job; 404 |
| `DELETE /jobs/:id` | | 204; 409 if the job is not `queued`; 404 (Part F) |
| `GET /jobs/stream` | | 200 `text/event-stream`, never ends (below) |

## The stream (Server-Sent Events)

```
event: job
id: 7
data: {"id":1,"fileName":"lecture-notes.pdf","pages":6,"printed":2,"status":"printing",...}

event: removed
id: 8
data: {"id":1}
```

- `job`: a job was added or changed. `data` is the whole job.
- `removed`: a job was cancelled, or removed by the cleanup job. `data` is `{ "id" }`.

Every change to every job is sent to every open stream. The stream does not send the jobs that
already exist: load `GET /jobs` once the stream is open.

## Background work

- **Worker**: prints queued jobs one at a time, oldest first. After a paper jam it waits
  `RETRY_MS`, then 2 × `RETRY_MS`, 4 × … (exponential backoff), at most `MAX_ATTEMPTS` tries in all.
- **Cleanup** (`@Cron`, every minute): removes `done` and `failed` jobs that finished more than
  `KEEP_FINISHED_MINUTES` ago, and sends `removed` for each.

# Week 10 Practice (Playwright) — Explain It

1. **In Part D you created the events through the API, but booked through the page. Why not do everything through the page? Why not everything through the API?**

   Creating events through the UI in every booking test would be slow, repetitive, and brittle (a bug in the New Event form would break unrelated booking tests), whereas using the `createEvent` API fixture is fast, gives each test its own isolated event, and cleans up automatically. Conversely, performing the booking itself through the API would skip testing the Vue form, client-side validation, router navigation, and rendered DOM. Arranging preconditions via the API and acting/asserting through the UI combines fast, isolated setup with genuine end-to-end verification of the user journey.

2. **The 47 Vue component tests pass with a fake API. Name one bug that only a Playwright test can find, and say why the component tests miss it.**

   A Playwright test can catch integration bugs such as a CORS misconfiguration, a mismatched endpoint path or JSON field name between Vue and NestJS (for example, `accessToken` vs `access_token`), or a broken JWT/401 auth flow against the real server. Vue component tests miss these because they replace the HTTP layer with mocked functions and hardcoded responses, so they never exercise real browser networking, NestJS controllers/guards, or PostgreSQL queries.

3. **Why is `await expect(page).toHaveURL('/my-bookings')` reliable when `expect(page.url()).toContain('/my-bookings')` is not?**

   `page.url()` is a synchronous check that runs immediately after clicking the button—before the async booking request finishes and Vue Router completes navigation—causing a race condition. `await expect(page).toHaveURL('/my-bookings')` is a web-first auto-retrying assertion that waits and retries until the URL matches (up to the timeout), so it succeeds reliably regardless of minor network or rendering delays.

4. **Your test passes alone and fails when the whole suite runs. Give two possible causes and how you would find which one it is.**

   Two common causes are **shared state interference** (another test running earlier or in parallel creates, books, or deletes records that affect your test's locators or counts) and **resource/timing contention** (running multiple workers slows down the API and browser, exposing race conditions or missing waits). To diagnose which one it is, run the suite with `--workers=1` to see if parallelism triggers the failure, and open the Playwright trace (`npm run report`) to inspect the exact DOM snapshots, extra events/rows, and network request timings at the moment the assertion failed.

5. **E2 mocks the booking request. What does that test prove, and what does it not prove?**

   E2 proves that the Vue frontend correctly handles a `409 Conflict` response from `POST /events/:id/bookings` by rendering the server's error message in a `role="alert"` element and re-enabling the `Book` button. It does not prove that the real NestJS API actually rejects overbooked requests with status 409 and that exact JSON format, nor that the PostgreSQL transaction prevents concurrent overbooking.

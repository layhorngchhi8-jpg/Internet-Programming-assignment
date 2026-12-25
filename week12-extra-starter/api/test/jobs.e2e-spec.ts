import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/setup.js';

// The HTTP side: answer fast, print later
describe('Print jobs (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
    http = request(app.getHttpServer());
  });
  afterEach(() => app.close());

  // Asks again until the job has the status, like a client that polls
  async function waitFor(id: number, status: string) {
    for (let i = 0; i < 100; i++) {
      const res = await http.get(`/jobs/${id}`).expect(200);
      if (res.body.status === status) return res.body;
      await new Promise((r) => setTimeout(r, 10));
    }
    throw new Error(`job ${id} never became ${status}`);
  }

  it('POST /jobs answers 202 at once, with the queued job and its Location', async () => {
    const res = await http
      .post('/jobs')
      .send({ fileName: 'notes.pdf', pages: 3 })
      .expect(202);
    expect(res.body).toMatchObject({
      id: 1,
      fileName: 'notes.pdf',
      pages: 3,
      printed: 0,
      status: 'queued',
    });
    expect(res.headers.location).toBe('/jobs/1');
  });

  it('the job is printed in the background, after the answer', async () => {
    await http
      .post('/jobs')
      .send({ fileName: 'notes.pdf', pages: 3 })
      .expect(202);
    const job = await waitFor(1, 'done');
    expect(job).toMatchObject({ printed: 3, attempts: 1, error: null });
    expect(job.finishedAt).toEqual(expect.any(String));
  });

  it('refuses a job without pages or with too many', async () => {
    await http.post('/jobs').send({ fileName: 'notes.pdf' }).expect(400);
    await http
      .post('/jobs')
      .send({ fileName: 'notes.pdf', pages: 51 })
      .expect(400);
    await http.post('/jobs').send({ fileName: '', pages: 1 }).expect(400);
  });

  it('GET /jobs lists the newest first; an unknown id is 404', async () => {
    await http.post('/jobs').send({ fileName: 'a.pdf', pages: 1 }).expect(202);
    await http.post('/jobs').send({ fileName: 'b.pdf', pages: 1 }).expect(202);
    const res = await http.get('/jobs').expect(200);
    expect(res.body.map((j: { fileName: string }) => j.fileName)).toEqual([
      'b.pdf',
      'a.pdf',
    ]);
    await http.get('/jobs/99').expect(404);
  });
});

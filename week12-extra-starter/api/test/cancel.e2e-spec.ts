import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/setup.js';

// Part F (stretch): DELETE /jobs/:id
describe('Cancel a job (e2e)', () => {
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

  it('only a queued job can be cancelled', async () => {
    // The first job is printing; the second one still waits behind it
    await http
      .post('/jobs')
      .send({ fileName: 'long.pdf', pages: 40 })
      .expect(202);
    await http
      .post('/jobs')
      .send({ fileName: 'short.pdf', pages: 1 })
      .expect(202);
    await http.delete('/jobs/2').expect(204);
    await http.get('/jobs/2').expect(404);
    await http.delete('/jobs/1').expect(409);
    await http.delete('/jobs/99').expect(404);
  });
});

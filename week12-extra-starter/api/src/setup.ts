import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

// Shared by main.ts and the e2e tests, so the tests run the app exactly as it runs for real
export function configureApp(app: INestApplication) {
  const config = app.get(ConfigService);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  // The Vue app runs on another port. CORS also covers the SSE stream:
  // EventSource is a cross-origin GET like any fetch.
  app.enableCors({ origin: config.get('WEB_ORIGIN') });
}

import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.validation.js';

export const PRINT_OPTIONS = Symbol('PRINT_OPTIONS');

export interface PrintOptions {
  pageMs: number;
  jamRate: number;
  retryMs: number;
  maxAttempts: number;
  keepFinishedMinutes: number;
  // Waiting is a parameter too, so a test can check the delays without waiting
  sleep: (ms: number) => Promise<void>;
}

export const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export const printOptionsProvider = {
  provide: PRINT_OPTIONS,
  inject: [ConfigService],
  useFactory: (config: ConfigService<Env, true>): PrintOptions => ({
    pageMs: config.get('PAGE_MS'),
    jamRate: config.get('JAM_RATE'),
    retryMs: config.get('RETRY_MS'),
    maxAttempts: config.get('MAX_ATTEMPTS'),
    keepFinishedMinutes: config.get('KEEP_FINISHED_MINUTES'),
    sleep,
  }),
};

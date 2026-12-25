import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

// Every setting, with a default, checked at start-up
export class Env {
  @IsIn(['development', 'production', 'test'])
  NODE_ENV: 'development' | 'production' | 'test' = 'development';

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3000;

  @IsString()
  WEB_ORIGIN: string = 'http://localhost:5173';

  // How long the pretend printer takes for one page
  @IsInt()
  @Min(0)
  PAGE_MS: number = 800;

  // The chance of a paper jam on each page, 0 (never) to 1 (always)
  @IsNumber()
  @Min(0)
  @Max(1)
  JAM_RATE: number = 0.15;

  // The first retry waits RETRY_MS, the next one twice as long, and so on
  @IsInt()
  @Min(0)
  RETRY_MS: number = 1000;

  @IsInt()
  @Min(1)
  MAX_ATTEMPTS: number = 3;

  @IsInt()
  @Min(0)
  KEEP_FINISHED_MINUTES: number = 2;
}

export function validateEnv(raw: Record<string, unknown>): Env {
  const env = plainToInstance(Env, raw, { enableImplicitConversion: true });
  const errors = validateSync(env);
  if (errors.length > 0) {
    const lines = errors.flatMap((e) => Object.values(e.constraints ?? {}));
    throw new Error(`Invalid environment:\n  ${lines.join('\n  ')}`);
  }
  return env;
}

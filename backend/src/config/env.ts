import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true } as dotenv.DotenvConfigOptions);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgres://postgres:postgres@localhost:5432/event_booking'),
  TEST_DATABASE_URL: z.string().min(1).optional(),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('dev-only-jwt-secret-change-me'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173')
});

export type AppEnv = z.infer<typeof envSchema>;

/**
 * Parses and validates runtime environment variables from a raw key-value map.
 */
export function parseEnv(raw: Record<string, string | undefined>): AppEnv {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}

let cachedEnv: AppEnv | null = null;

/**
 * Returns the validated process environment configuration, caching after first load.
 */
export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

/**
 * Clears cached environment configuration (intended for test isolation).
 */
export function resetEnvCache(): void {
  cachedEnv = null;
}

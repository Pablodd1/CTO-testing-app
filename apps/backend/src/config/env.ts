import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).optional().default('development'),
  PORT: z.coerce.number().int().positive().optional().default(3001),
  DATABASE_URL: z.string().min(1).optional().default('postgres://postgres:postgres@localhost:5432/vitals'),
  JWT_SECRET: z.string().min(32).optional().default('dev-dev-dev-dev-dev-dev-dev-dev-dev-dev-32chars'),
  CORS_ORIGIN: z.string().optional().default('*'),
});

export type Env = z.infer<typeof envSchema>;

export function getEnv(raw: NodeJS.ProcessEnv = process.env): Env {
  return envSchema.parse(raw);
}

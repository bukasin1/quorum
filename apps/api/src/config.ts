import { brand } from '@app/shared';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url(),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CORS_ORIGINS: z
    .string()
    .default(process.env.RENDER_EXTERNAL_URL ?? 'http://localhost:5173')
    .transform((v) =>
      v
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    ),
  /** Directory of the built web app to serve from the API (single-origin deploys). */
  WEB_DIST_DIR: z.string().optional(),
  /** Defaults to true in production; set to "false" to run a production build over plain HTTP. */
  COOKIE_SECURE: z.enum(['true', 'false']).optional(),
  /** Number of reverse proxies in front of the API (Express "trust proxy"); 0 when exposed directly. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  /** Public URL of the web app, used for links in emails. */
  APP_URL: z
    .string()
    .url()
    .default(process.env.RENDER_EXTERNAL_URL ?? 'http://localhost:5173'),
  /** log: print emails to the console; memory: keep them for GET /api/dev/outbox; smtp: send. */
  MAIL_TRANSPORT: z.enum(['log', 'memory', 'smtp']).default('log'),
  SMTP_URL: z.string().optional(),
  /** Defaults to the SMTP login when it is an email address (required by Gmail). */
  MAIL_FROM: z.string().optional(),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const smtpUser = parsed.data.SMTP_URL
  ? decodeURIComponent(new URL(parsed.data.SMTP_URL).username)
  : '';
const senderAddress = smtpUser.includes('@') ? smtpUser : `no-reply@${brand.slug}.local`;

export const config = {
  ...parsed.data,
  MAIL_FROM: parsed.data.MAIL_FROM ?? `${brand.name} <${senderAddress}>`,
};
export const isProduction = config.NODE_ENV === 'production';
export const secureCookies = config.COOKIE_SECURE ? config.COOKIE_SECURE === 'true' : isProduction;

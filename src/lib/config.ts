import 'dotenv/config';
import { z } from 'zod';
const schema=z.object({NODE_ENV:z.enum(['development','test','production']).default('development'),PORT:z.coerce.number().default(3000),DATABASE_URL:z.string().url(),REDIS_URL:z.string().url().optional(),JWT_SECRET:z.string().min(32),ACCESS_TOKEN_TTL:z.string().default('15m'),WEB_ORIGIN:z.string().url().default('http://localhost:3001'),COOKIE_SECURE:z.coerce.boolean().default(false),GOOGLE_CLIENT_ID:z.string().optional()});
export const config=schema.parse(process.env);

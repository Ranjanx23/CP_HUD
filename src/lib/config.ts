import 'dotenv/config';
import { z } from 'zod';
const schema=z.object({NODE_ENV:z.enum(['development','test','production']).default('development'),PORT:z.coerce.number().default(3000),DATABASE_URL:z.string().optional(),REDIS_URL:z.string().optional(),JWT_SECRET:z.string().optional(),ACCESS_TOKEN_TTL:z.string().default('15m'),WEB_ORIGIN:z.string().default('http://localhost:3001'),COOKIE_SECURE:z.coerce.boolean().default(false),GOOGLE_CLIENT_ID:z.string().optional(),PISTON_URL:z.string().optional(),ADMIN_EMAIL:z.string().email().default('iyugx23@gmail.com')});
export const config=schema.parse(process.env);

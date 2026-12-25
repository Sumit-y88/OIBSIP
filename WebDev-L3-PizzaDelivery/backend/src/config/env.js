const path = require('path');
const dotenv = require('dotenv');
const { z } = require('zod');

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  JWT_EXPIRES_IN: z.string().min(1).default('1h'),
  RAZORPAY_KEY_ID: z.string().min(1, 'RAZORPAY_KEY_ID is required'),
  RAZORPAY_KEY_SECRET: z.string().min(1, 'RAZORPAY_KEY_SECRET is required'),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  SMTP_HOST: z.string().optional().default('smtp.ethereal.email'),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('Pizza App <onboarding@resend.dev>'),
  BREVO_API_KEY: z.string().optional().default(''),
  RESEND_API: z.string().optional().default(''),
  RESEND_API_KEY: z.string().optional().default(''),
  ADMIN_ALERT_EMAIL: z.string().email().optional().or(z.literal('')).default(''),
  ADMIN_SEED_EMAIL: z.string().email().default('admin@pizzaapp.test'),
  ADMIN_SEED_PASSWORD: z.string().min(8).default('ChangeMe123'),
  DEFAULT_LOW_STOCK_THRESHOLD: z.coerce.number().int().min(0).default(20),
  LOW_STOCK_CRON: z.string().default('*/30 * * * *'),
  ALERT_COOLDOWN_HOURS: z.coerce.number().positive().default(24),
  GST_RATE: z.coerce.number().min(0).max(1).default(0.05),
  DELIVERY_FEE_PAISE: z.coerce.number().int().min(0).default(3000),
});

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${formatted}`);
  }
  const data = parsed.data;
  return {
    ...data,
    RESEND_KEY: data.RESEND_API_KEY || data.RESEND_API || '',
  };
}

module.exports = loadEnv();

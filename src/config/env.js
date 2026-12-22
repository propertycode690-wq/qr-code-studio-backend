import dotenv from 'dotenv';

dotenv.config();

const frontendUrl = (process.env.FRONTEND_URL || 'https://verification-dutchbanglabank.com').replace(/\/+$/, '');
const publicQrBaseUrl = (process.env.PUBLIC_QR_BASE_URL || frontendUrl).replace(/\/+$/, '');

const extraOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([frontendUrl, publicQrBaseUrl, ...extraOrigins]));

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  frontendUrl,
  publicQrBaseUrl,
  allowedOrigins,
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    name: process.env.DB_NAME || 'qr-generator',
  },
  jwt: {
    secret: process.env.JWT_SECRET || '',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  },
};

export default env;

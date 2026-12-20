import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const jwtSecret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16
  ? process.env.JWT_SECRET.trim()
  : (() => {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET must be set to a strong string (16+ characters) in production.');
      }
      console.warn('[TraceBox] JWT_SECRET not configured; generating ephemeral in-memory secret for development.');
      return crypto.randomBytes(32).toString('hex');
    })();

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tracebox',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || `http://localhost:${Number(process.env.PORT) || 5000}`).replace(/\/$/, ''),
  maxPayloadSize: process.env.MAX_PAYLOAD_SIZE || '2mb',
  forwardTimeoutMs: Math.max(1000, Number(process.env.FORWARD_TIMEOUT_MS) || 8000),
  maxResponseBodyBytes: Math.max(4096, Number(process.env.MAX_RESPONSE_BODY_BYTES) || 65536),
  maxRetryAttempts: Math.min(5, Math.max(0, Number(process.env.MAX_RETRY_ATTEMPTS ?? 3))),
  retryBaseDelayMs: Math.max(250, Number(process.env.RETRY_BASE_DELAY_MS) || 1000),
  allowLocalForwarding: process.env.ALLOW_LOCAL_FORWARDING === 'true',
};

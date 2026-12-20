import { Router } from 'express';
import multer from 'multer';
import { receiveWebhook } from '../controllers/webhookController.js';
import { createRateLimiter } from '../middleware/rateLimit.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 2 * 1024 * 1024,
    files: 5,
    fields: 50,
  },
});

const webhookLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 300,
  message: 'Webhook rate limit exceeded for this IP.',
});

function maybeParseMultipart(req, res, next) {
  const ct = String(req.headers['content-type'] || '');
  if (ct.includes('multipart/form-data')) {
    return upload.any()(req, res, next);
  }
  return next();
}

router.all('/:endpointId', webhookLimiter, maybeParseMultipart, receiveWebhook);

export default router;

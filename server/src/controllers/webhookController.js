import { Endpoint } from '../models/Endpoint.js';
import { Request } from '../models/Request.js';
import { emitToUser } from '../services/socketService.js';
import {
  serializeRequest,
  emitDashboardStats,
  executeForwardingWithRetry,
} from '../services/retryService.js';

export async function receiveWebhook(req, res, next) {
  try {
    const { endpointId } = req.params;
    if (typeof endpointId !== 'string' || !/^wh_[a-z0-9]+$/i.test(endpointId)) {
      return res.status(404).json({ message: 'Webhook endpoint not found.' });
    }

    const endpoint = await Endpoint.findOne({ endpointId });
    if (!endpoint) {
      return res.status(404).json({ message: 'Webhook endpoint not found.' });
    }

    if (!endpoint.isActive) {
      return res.status(410).json({ message: 'Webhook endpoint is paused or inactive.' });
    }

    // Idempotency key support to prevent duplicate processing
    const rawIdemKey =
      req.headers['idempotency-key'] ||
      req.headers['x-idempotency-key'] ||
      req.headers['x-webhook-id'] ||
      null;
    const idempotencyKey = typeof rawIdemKey === 'string' && rawIdemKey.trim()
      ? rawIdemKey.trim().slice(0, 128)
      : null;

    if (idempotencyKey) {
      const duplicate = await Request.findOne({ endpointId: endpoint.endpointId, idempotencyKey });
      if (duplicate) {
        return res.status(200).json({
          received: true,
          duplicate: true,
          requestId: duplicate._id.toString(),
          forwardingStatus: duplicate.forwardingStatus,
        });
      }
    }

    // Preserve raw body captured by body parser verify hook or multipart fields
    const rawBody = typeof req.rawBody === 'string' ? req.rawBody : '';
    const contentType = String(req.headers['content-type'] || '');
    let parsedBody = req.body ?? null;

    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      parsedBody = {
        fields: req.body || {},
        files: req.files.map((f) => ({
          fieldname: f.fieldname,
          originalname: f.originalname,
          mimetype: f.mimetype,
          size: f.size,
        })),
      };
    }

    const payloadSize = rawBody
      ? Buffer.byteLength(rawBody, 'utf8')
      : parsedBody
        ? Buffer.byteLength(JSON.stringify(parsedBody), 'utf8')
        : 0;

    const shouldForward = Boolean(endpoint.forwardingEnabled && endpoint.destinationUrl);
    const sourceIp = (req.headers['x-forwarded-for']?.toString().split(',')[0] || req.ip || '').trim();

    let requestDoc;
    try {
      requestDoc = await Request.create({
        userId: endpoint.userId,
        endpointRef: endpoint._id,
        endpointId: endpoint.endpointId,
        method: req.method.toUpperCase(),
        originalUrl: req.originalUrl,
        sourceIp,
        contentType,
        headers: req.headers || {},
        query: req.query || {},
        body: parsedBody,
        rawBody,
        payloadSize,
        idempotencyKey,
        captureStatus: 'Captured',
        forwardingStatus: shouldForward ? 'Pending' : 'Received',
      });
    } catch (err) {
      if (err.code === 11000 && idempotencyKey) {
        const duplicate = await Request.findOne({ endpointId: endpoint.endpointId, idempotencyKey });
        return res.status(200).json({
          received: true,
          duplicate: true,
          requestId: duplicate?._id?.toString() || null,
        });
      }
      throw err;
    }

    const userId = endpoint.userId.toString();
    emitToUser(userId, 'request:captured', serializeRequest(requestDoc));
    await emitDashboardStats(userId);

    // Acknowledge caller quickly, then perform forwarding & controlled retries asynchronously
    if (shouldForward) {
      setImmediate(() => {
        executeForwardingWithRetry({ endpoint, requestDoc, isReplay: false }).catch((err) => {
          console.error('[TraceBox Forwarding Error]', err.message);
        });
      });
    }

    return res.status(200).json({
      received: true,
      requestId: requestDoc._id.toString(),
      endpointId: endpoint.endpointId,
      captureStatus: 'Captured',
      forwardingStatus: requestDoc.forwardingStatus,
    });
  } catch (err) {
    next(err);
  }
}

import { env } from '../config/env.js';
import { Request } from '../models/Request.js';
import { DeliveryAttempt } from '../models/DeliveryAttempt.js';
import { forwardWebhookRequest } from './forwardingService.js';
import { emitToUser } from './socketService.js';
import { redactHeaders } from '../utils/redact.js';

export function serializeRequest(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: obj._id.toString(),
    endpointId: obj.endpointId,
    method: obj.method,
    originalUrl: obj.originalUrl,
    sourceIp: obj.sourceIp || '',
    contentType: obj.contentType || '',
    headers: redactHeaders(obj.headers || {}),
    query: obj.query || {},
    body: obj.body ?? null,
    rawBody: obj.rawBody || '',
    payloadSize: obj.payloadSize || 0,
    idempotencyKey: obj.idempotencyKey || null,
    receivedAt: obj.receivedAt,
    captureStatus: obj.captureStatus,
    forwardingStatus: obj.forwardingStatus,
    destinationStatusCode: obj.destinationStatusCode ?? null,
    destinationResponseHeaders: redactHeaders(obj.destinationResponseHeaders || {}),
    destinationResponse: obj.destinationResponse || '',
    deliveryDuration: obj.deliveryDuration ?? null,
    errorMessage: obj.errorMessage || '',
    retryCount: obj.retryCount || 0,
  };
}

export async function emitDashboardStats(userId) {
  const [totalEndpoints, totalRequests, forwardedCount, failedCount] = await Promise.all([
    import('../models/Endpoint.js').then(({ Endpoint }) => Endpoint.countDocuments({ userId })),
    Request.countDocuments({ userId }),
    Request.countDocuments({ userId, forwardingStatus: 'Forwarded' }),
    Request.countDocuments({ userId, forwardingStatus: 'Failed' }),
  ]);

  emitToUser(userId, 'stats:updated', {
    totalEndpoints,
    totalRequests,
    forwardedCount,
    failedCount,
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function executeForwardingWithRetry({ endpoint, requestDoc, isReplay = false }) {
  const userId = requestDoc.userId.toString();
  const existingCount = await DeliveryAttempt.countDocuments({ requestId: requestDoc._id });
  const maxRetries = isReplay ? 0 : Math.min(endpoint.maxRetries ?? env.maxRetryAttempts, env.maxRetryAttempts);

  let attemptNumber = existingCount;
  let lastResult = null;
  let retriesUsed = requestDoc.retryCount || 0;

  for (let i = 0; i <= maxRetries; i += 1) {
    if (i > 0) {
      const backoffMs = env.retryBaseDelayMs * Math.pow(2, i - 1);
      await sleep(backoffMs);
      retriesUsed += 1;
    }

    const attemptType = isReplay ? 'replay' : i === 0 ? 'initial' : 'retry';
    attemptNumber += 1;

    const result = await forwardWebhookRequest({ endpoint, requestDoc, attemptType });
    lastResult = result;

    const attemptDoc = await DeliveryAttempt.create({
      userId: requestDoc.userId,
      requestId: requestDoc._id,
      attemptNumber,
      attemptType,
      status: result.status,
      destinationUrl: endpoint.destinationUrl,
      responseStatusCode: result.statusCode,
      responseHeaders: result.responseHeaders,
      responseBody: result.responseBody,
      duration: result.duration,
      errorMessage: result.errorMessage,
    });

    emitToUser(userId, 'attempt:created', {
      requestId: requestDoc._id.toString(),
      attempt: {
        id: attemptDoc._id.toString(),
        requestId: attemptDoc.requestId.toString(),
        attemptNumber: attemptDoc.attemptNumber,
        attemptType: attemptDoc.attemptType,
        status: attemptDoc.status,
        destinationUrl: attemptDoc.destinationUrl,
        responseStatusCode: attemptDoc.responseStatusCode,
        responseBody: attemptDoc.responseBody,
        duration: attemptDoc.duration,
        errorMessage: attemptDoc.errorMessage,
        createdAt: attemptDoc.createdAt,
      },
    });

    // Update the parent request ONLY on initial or automatic retry (preserve original request record on replay)
    if (!isReplay) {
      requestDoc.forwardingStatus = result.status;
      requestDoc.destinationStatusCode = result.statusCode;
      requestDoc.destinationResponseHeaders = result.responseHeaders;
      requestDoc.destinationResponse = result.responseBody;
      requestDoc.deliveryDuration = result.duration;
      requestDoc.errorMessage = result.errorMessage;
      requestDoc.retryCount = retriesUsed;
      await requestDoc.save();

      emitToUser(userId, 'request:updated', serializeRequest(requestDoc));
      await emitDashboardStats(userId);
    }

    if (result.status === 'Forwarded' || !result.retryable) {
      break;
    }
  }

  return lastResult;
}

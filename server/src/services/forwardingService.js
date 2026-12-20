import axios from 'axios';
import { env } from '../config/env.js';
import { validateDestinationUrl } from '../utils/ssrfGuard.js';
import { sanitizeHeadersForForwarding, redactHeaders, truncateBody } from '../utils/redact.js';

export function isTransientFailure({ statusCode, errorCode }) {
  // Retry network/timeout failures and 429 / 502 / 503 / 504 only.
  // Never retry standard 4xx client errors indiscriminately.
  if (!statusCode) {
    const transientCodes = new Set([
      'ECONNABORTED',
      'ETIMEDOUT',
      'ECONNRESET',
      'ECONNREFUSED',
      'EAI_AGAIN',
      'ENOTFOUND',
      'ERR_NETWORK',
    ]);
    return !errorCode || transientCodes.has(errorCode);
  }
  return statusCode === 429 ||  statusCode === 500 ||statusCode === 502 || statusCode === 503 || statusCode === 504;
}

export async function forwardWebhookRequest({ endpoint, requestDoc, attemptType = 'initial' }) {
  const startedAt = Date.now();
  const destinationUrl = endpoint.destinationUrl?.trim();

  if (!destinationUrl) {
    return {
      status: 'Failed',
      statusCode: null,
      responseHeaders: {},
      responseBody: '',
      duration: 0,
      errorMessage: 'No destination URL configured on this endpoint.',
      retryable: false,
    };
  }

  const ssrfCheck = await validateDestinationUrl(destinationUrl, { resolveDns: true });
  if (!ssrfCheck.valid) {
    return {
      status: 'Failed',
      statusCode: null,
      responseHeaders: {},
      responseBody: '',
      duration: Date.now() - startedAt,
      errorMessage: `Blocked by URL security policy: ${ssrfCheck.reason}`,
      retryable: false,
    };
  }
  let targetUrl;
  try {
    const parsed = new URL(ssrfCheck.url);
    if (requestDoc.query && typeof requestDoc.query === 'object') {
      for (const [k, v] of Object.entries(requestDoc.query)) {
        if (v !== undefined && v !== null && !parsed.searchParams.has(k)) {
          parsed.searchParams.append(k, String(v));
        }
      }
    }
    targetUrl = parsed.toString();
  } catch {
    return {
      status: 'Failed',
      statusCode: null,
      responseHeaders: {},
      responseBody: '',
      duration: Date.now() - startedAt,
      errorMessage: 'Invalid destination URL.',
      retryable: false,
    };
  }

  const forwardHeaders = sanitizeHeadersForForwarding(requestDoc.headers);
  forwardHeaders['x-tracebox-endpoint-id'] = endpoint.endpointId;
  forwardHeaders['x-tracebox-request-id'] = requestDoc._id.toString();
  forwardHeaders['x-tracebox-attempt-type'] = attemptType;
  if (requestDoc.idempotencyKey) {
    forwardHeaders['x-idempotency-key'] = requestDoc.idempotencyKey;
  }

  const method = (requestDoc.method || 'POST').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const payloadData = hasBody
    ? (requestDoc.rawBody && requestDoc.rawBody.length > 0
        ? requestDoc.rawBody
        : requestDoc.body !== null && requestDoc.body !== undefined
          ? requestDoc.body
          : undefined)
    : undefined;

  try {
    const response = await axios({
      method,
      url: targetUrl,
      headers: forwardHeaders,
      data: payloadData,
      timeout: env.forwardTimeoutMs,
      maxRedirects: 0, // Block redirects to prevent redirect-based SSRF
      maxContentLength: env.maxResponseBodyBytes * 2,
      maxBodyLength: 10 * 1024 * 1024,
      responseType: 'text',
      transformResponse: [(data) => data],
      validateStatus: () => true, // Capture all HTTP statuses cleanly
    });

    const duration = Date.now() - startedAt;
    const statusCode = response.status;
    const responseHeaders = redactHeaders(response.headers || {});
    const responseBody = truncateBody(response.data, env.maxResponseBodyBytes);
    const isFailed = statusCode >= 500 || statusCode === 429;

    return {
      status: isFailed ? 'Failed' : 'Forwarded',
      statusCode,
      responseHeaders,
      responseBody,
      duration,
      errorMessage: isFailed ? `Destination returned HTTP ${statusCode}.` : '',
      retryable: isTransientFailure({ statusCode }),
    };
  } catch (err) {
    const duration = Date.now() - startedAt;
    const errorCode = err.code || '';
    const message = errorCode === 'ECONNABORTED' || errorCode === 'ETIMEDOUT'
      ? `Destination request timed out after ${env.forwardTimeoutMs}ms.`
      : err.message || 'Network error while forwarding request.';

    return {
      status: 'Failed',
      statusCode: null,
      responseHeaders: {},
      responseBody: '',
      duration,
      errorMessage: message,
      retryable: isTransientFailure({ statusCode: null, errorCode }),
    };
  }
}

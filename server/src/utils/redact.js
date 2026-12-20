const SENSITIVE_HEADER_PATTERNS = [
  /^authorization$/i,
  /^proxy-authorization$/i,
  /^cookie$/i,
  /^set-cookie$/i,
  /^x-api-key$/i,
  /^x-auth-token$/i,
  /^x-access-token$/i,
  /^x-refresh-token$/i,
  /^x-webhook-secret$/i,
  /^x-tracebox-token$/i,
  /secret/i,
  /token/i,
  /password/i,
  /credential/i,
  /api[-_]?key/i,
];

const HOP_BY_HOP_AND_INTERNAL_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'content-length',
  'authorization',
  'cookie',
  'x-tracebox-auth',
  'x-tracebox-token',
]);

export function isSensitiveHeader(key) {
  return SENSITIVE_HEADER_PATTERNS.some((pattern) => pattern.test(key));
}

export function redactHeaders(headers = {}) {
  const result = {};
  if (!headers || typeof headers !== 'object') return result;
  for (const [rawKey, rawValue] of Object.entries(headers)) {
    const key = String(rawKey);
    if (isSensitiveHeader(key)) {
      result[key] = '[Redacted]';
    } else if (Array.isArray(rawValue)) {
      result[key] = rawValue.map(String).join(', ');
    } else if (rawValue !== undefined && rawValue !== null) {
      result[key] = String(rawValue);
    }
  }
  return result;
}

export function sanitizeHeadersForForwarding(headers = {}) {
  const out = {};
  if (!headers || typeof headers !== 'object') return out;
  for (const [rawKey, rawValue] of Object.entries(headers)) {
    const lower = rawKey.toLowerCase();
    if (HOP_BY_HOP_AND_INTERNAL_HEADERS.has(lower)) continue;
    if (lower.startsWith('x-tracebox-')) continue;
    if (lower.startsWith('x-forwarded-')) continue;
    if (rawValue === undefined || rawValue === null) continue;
    out[rawKey] = Array.isArray(rawValue) ? rawValue.join(', ') : String(rawValue);
  }
  return out;
}

export function truncateBody(value, maxBytes = 65536) {
  if (value === undefined || value === null) return '';
  const str = typeof value === 'string' ? value : safeJsonStringify(value);
  const buf = Buffer.from(str, 'utf8');
  if (buf.length <= maxBytes) return str;
  return buf.subarray(0, maxBytes).toString('utf8') + '\n... [truncated]';
}

export function safeJsonStringify(value) {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

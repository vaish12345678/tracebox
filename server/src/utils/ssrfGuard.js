import dns from 'dns/promises';
import net from 'net';
import { env } from '../config/env.js';

function isPrivateIPv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  // Unspecified, loopback, private RFC1918, link-local / cloud metadata, CGNAT, multicast, reserved
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && parts[2] === 2) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateIPv6(ip) {
  const normalized = ip.toLowerCase().trim();
  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // Unique local
  if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
    return true; // Link-local
  }
  if (normalized.startsWith('ff')) return true; // Multicast
  // IPv4-mapped IPv6 address (e.g., ::ffff:127.0.0.1)
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
    return true;
  }
  return false;
}

export function isBlockedIp(ip) {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIPv4(ip);
  if (version === 6) return isPrivateIPv6(ip);
  return true;
}

/**
 * Validates that a destination URL is safe to forward to (blocks SSRF targets).
 * Loopback/private targets are only permitted when ALLOW_LOCAL_FORWARDING=true.
 */
export async function validateDestinationUrl(rawUrl, { resolveDns = true } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { valid: false, reason: 'Destination URL must be a valid string.' };
  }

  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: 'Destination URL is not a valid URL.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Destination URL must use http:// or https://.' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Destination URL must not embed credentials.' };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();

  if (!hostname) {
    return { valid: false, reason: 'Destination URL must include a hostname.' };
  }

  if (!env.allowLocalForwarding) {
    if (
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.endsWith('.local') ||
      hostname === 'metadata.google.internal'
    ) {
      return {
        valid: false,
        reason: 'Local or internal destination hostnames are blocked. Set ALLOW_LOCAL_FORWARDING=true for local dev.',
      };
    }

    if (net.isIP(hostname) && isBlockedIp(hostname)) {
      return {
        valid: false,
        reason: 'Private, loopback, and link-local IP addresses are blocked.',
      };
    }

    if (resolveDns && !net.isIP(hostname)) {
      try {
        const records = await dns.lookup(hostname, { all: true, verbatim: true });
        if (!records.length) {
          return { valid: false, reason: 'Could not resolve destination hostname.' };
        }
        for (const record of records) {
          if (isBlockedIp(record.address)) {
            return {
              valid: false,
              reason: 'Destination hostname resolves to a blocked private or internal IP address.',
            };
          }
        }
      } catch {
        return { valid: false, reason: 'Unable to resolve destination hostname via DNS.' };
      }
    }
  }

  return { valid: true, url: parsed.toString() };
}

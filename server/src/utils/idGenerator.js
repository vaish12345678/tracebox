import crypto from 'crypto';

export function generateEndpointId() {
  // URL-safe, collision-resistant endpoint identifier
  const randomPart = crypto.randomBytes(6).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '');
  return `wh_${randomPart.slice(0, 10)}${crypto.randomBytes(2).toString('hex')}`;
}

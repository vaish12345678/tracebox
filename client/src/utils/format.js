export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function formatRelativeTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  const diffSec = Math.round((Date.now() - date.getTime()) / 1000);
  if (diffSec < 5) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay}d ago`;
}

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(ms) {
  if (ms === null || ms === undefined) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function formatJsonOrRaw(body, rawBody) {
  if (rawBody && typeof rawBody === 'string') {
    const trimmed = rawBody.trim();
    if (trimmed) {
      try {
        return { text: JSON.stringify(JSON.parse(trimmed), null, 2), isJson: true };
      } catch {
        return { text: rawBody, isJson: false };
      }
    }
  }
  if (body !== null && body !== undefined) {
    if (typeof body === 'string') {
      if (!body.trim()) return { text: '', isJson: false };
      try {
        return { text: JSON.stringify(JSON.parse(body), null, 2), isJson: true };
      } catch {
        return { text: body, isJson: false };
      }
    }
    if (typeof body === 'object' && Object.keys(body).length === 0) {
      return { text: '', isJson: false };
    }
    try {
      return { text: JSON.stringify(body, null, 2), isJson: true };
    } catch {
      return { text: String(body), isJson: false };
    }
  }
  return { text: '', isJson: false };
}

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

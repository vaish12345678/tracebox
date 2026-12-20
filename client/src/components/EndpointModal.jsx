import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { extractErrorMessage } from '../utils/format.js';

export function EndpointModal({ isOpen, onClose, onSubmit, initialData = null }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [forwardingEnabled, setForwardingEnabled] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [maxRetries, setMaxRetries] = useState(3);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(initialData?.name || '');
    setDescription(initialData?.description || '');
    setDestinationUrl(initialData?.destinationUrl || '');
    setForwardingEnabled(Boolean(initialData?.forwardingEnabled));
    setIsActive(initialData?.isActive !== false);
    setMaxRetries(initialData?.maxRetries ?? 3);
    setError('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Enter an endpoint name with at least 2 characters.');
      return;
    }

    if (forwardingEnabled && !destinationUrl.trim()) {
      setError('Provide a destination URL before enabling automatic forwarding.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim(),
        destinationUrl: destinationUrl.trim(),
        forwardingEnabled,
        isActive,
        maxRetries: Number(maxRetries),
      });
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4" role="dialog" aria-modal="true" aria-labelledby="endpoint-modal-title">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 id="endpoint-modal-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {initialData ? 'Edit Endpoint' : 'Create Webhook Endpoint'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="ep-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Endpoint Name
            </label>
            <input
              id="ep-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Stripe Billing Events"
              required
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="ep-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description (optional)
            </label>
            <input
              id="ep-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Captures invoice and subscription lifecycle webhooks"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="ep-dest" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Destination Backend URL (optional)
            </label>
            <input
              id="ep-dest"
              type="url"
              value={destinationUrl}
              onChange={(e) => setDestinationUrl(e.target.value)}
              placeholder="https://api.example.com/webhooks/stripe"
              className="w-full font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              Private and localhost addresses are blocked unless <code className="font-mono">ALLOW_LOCAL_FORWARDING=true</code> is set on the server.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={forwardingEnabled}
                onChange={(e) => setForwardingEnabled(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
              />
              <span>
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">Auto-forwarding</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Forward captured requests immediately</span>
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500"
              />
              <span>
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">Endpoint active</span>
                <span className="block text-xs text-slate-500 dark:text-slate-400">Accept incoming HTTP requests</span>
              </span>
            </label>
          </div>

          <div>
            <label htmlFor="ep-retries" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Max automatic retries on transient errors
            </label>
            <select
              id="ep-retries"
              value={maxRetries}
              onChange={(e) => setMaxRetries(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {[0, 1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={n}>
                  {n === 0 ? 'Disabled (0 retries)' : `${n} ${n === 1 ? 'retry' : 'retries'} (exponential backoff)`}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Saving...' : initialData ? 'Save Changes' : 'Create Endpoint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, Webhook } from 'lucide-react';
import { api } from '../services/api.js';
import { CopyButton } from '../components/CopyButton.jsx';
import { EndpointModal } from '../components/EndpointModal.jsx';
import { SkeletonRows } from '../components/SkeletonRows.jsx';
import { extractErrorMessage, formatDateTime } from '../utils/format.js';

export function EndpointsPage({ refreshTrigger = 0 }) {
  const [endpoints, setEndpoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const loadEndpoints = useCallback(async () => {
    setError('');
    try {
      const { data } = await api.get('/endpoints');
      setEndpoints(data.endpoints || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load endpoints.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEndpoints();
  }, [loadEndpoints, refreshTrigger]);

  const handleSave = async (payload) => {
    if (editing) {
      const { data } = await api.put(`/endpoints/${editing.id}`, payload);
      setEndpoints((prev) => prev.map((ep) => (ep.id === editing.id ? data.endpoint : ep)));
    } else {
      const { data } = await api.post('/endpoints', payload);
      setEndpoints((prev) => [data.endpoint, ...prev]);
    }
  };

  const handleToggleForwarding = async (endpoint) => {
    setError('');
    try {
      const { data } = await api.put(`/endpoints/${endpoint.id}`, {
        forwardingEnabled: !endpoint.forwardingEnabled,
      });
      setEndpoints((prev) => prev.map((ep) => (ep.id === endpoint.id ? data.endpoint : ep)));
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not update forwarding setting.'));
    }
  };

  const handleDelete = async (endpoint) => {
    setError('');
    try {
      await api.delete(`/endpoints/${endpoint.id}`);
      setEndpoints((prev) => prev.filter((ep) => ep.id !== endpoint.id));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete endpoint.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">Endpoints</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Create unique webhook URLs and configure destination forwarding.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>New Endpoint</span>
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        {loading ? (
          <SkeletonRows rows={4} columns={5} />
        ) : endpoints.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <Webhook className="w-8 h-8 mx-auto text-slate-400 dark:text-slate-500 mb-3" />
            <h2 className="text-sm font-medium text-slate-900 dark:text-slate-100">No endpoints created yet</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Generate your first webhook endpoint to capture incoming HTTP requests from Stripe, GitHub, Shopify, or custom services.
            </p>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Endpoint</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {endpoints.map((ep) => (
              <div key={ep.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <Link
                      to={`/endpoints/${ep.id}`}
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                      {ep.name}
                    </Link>
                    <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                    <span className={`text-xs font-medium ${ep.isActive ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}>
                      {ep.isActive ? 'Active' : 'Paused'}
                    </span>
                    <span className="text-xs text-slate-400" aria-hidden="true">·</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {ep.requestCount || 0} requests
                    </span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <code className="font-mono text-xs text-slate-700 dark:text-slate-300 break-all">
                      {ep.webhookUrl}
                    </code>
                    <CopyButton value={ep.webhookUrl} label="Copy URL" className="py-0.5 px-2 text-[11px]" />
                  </div>

                  <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                    <span>
                      Destination:{' '}
                      <span className="font-mono text-slate-700 dark:text-slate-300">
                        {ep.destinationUrl || 'Capture only (no destination)'}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Created {formatDateTime(ep.createdAt)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={() => handleToggleForwarding(ep)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                      ep.forwardingEnabled
                        ? 'border-emerald-200 dark:border-emerald-800/80 text-emerald-700 dark:text-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {ep.forwardingEnabled ? 'Forwarding On' : 'Forwarding Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(ep);
                      setModalOpen(true);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Edit
                  </button>
                  <Link
                    to={`/endpoints/${ep.id}`}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Details
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(ep)}
                    title="Delete endpoint"
                    aria-label={`Delete ${ep.name}`}
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <EndpointModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSave}
        initialData={editing}
      />
    </div>
  );
}

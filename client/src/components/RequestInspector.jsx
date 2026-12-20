import { useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { CopyButton } from './CopyButton.jsx';
import { MethodLabel } from './MethodLabel.jsx';
import { StatusLabel } from './StatusLabel.jsx';
import { formatBytes, formatDateTime, formatDuration, formatJsonOrRaw } from '../utils/format.js';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'headers', label: 'Headers' },
  { id: 'query', label: 'Query' },
  { id: 'body', label: 'Body' },
  { id: 'response', label: 'Response' },
  { id: 'attempts', label: 'Attempts' },
];

export function RequestInspector({ request, attempts = [], loading = false, replaying = false, onReplay, onClose }) {
  const [activeTab, setActiveTab] = useState('overview');

  if (!request) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-10 text-center text-sm text-slate-500 dark:text-slate-400">
        Select a captured request to inspect its headers, payload, forwarding response, and retry history.
      </div>
    );
  }

  const headerEntries = Object.entries(request.headers || {});
  const queryEntries = Object.entries(request.query || {});
  const formattedBody = formatJsonOrRaw(request.body, request.rawBody);
  const formattedResponse = formatJsonOrRaw(null, request.destinationResponse);

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#111827]">
      <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <MethodLabel method={request.method} />
            <span className="font-mono text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
              {request.originalUrl}
            </span>
          </div>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums flex-wrap">
            <span className="font-mono">{request.endpointId}</span>
            <span aria-hidden="true">·</span>
            <span>{formatDateTime(request.receivedAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{formatBytes(request.payloadSize)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onReplay}
            disabled={replaying}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60 transition-colors whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${replaying ? 'animate-spin' : ''}`} />
            <span>{replaying ? 'Replaying...' : 'Replay'}</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 px-5 border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400 dark:border-blue-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
              {tab.id === 'attempts' && attempts.length > 0 ? ` (${attempts.length})` : ''}
              {tab.id === 'query' && queryEntries.length > 0 ? ` (${queryEntries.length})` : ''}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-5 text-sm">
        {loading ? (
          <div className="space-y-3">
            <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
            <div className="h-28 w-full rounded bg-slate-200 dark:bg-slate-800 animate-pulse" />
          </div>
        ) : activeTab === 'overview' ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Capture</div>
                <StatusLabel status={request.captureStatus || 'Captured'} />
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Forwarding</div>
                <StatusLabel status={request.forwardingStatus} />
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">HTTP Status</div>
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {request.destinationStatusCode ?? '—'}
                </span>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Duration</div>
                <span className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatDuration(request.deliveryDuration)}
                </span>
              </div>
            </div>

            <dl className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {[
                { label: 'Request ID', value: request.id, copy: true },
                { label: 'Endpoint ID', value: request.endpointId, copy: true },
                { label: 'Method', value: request.method },
                { label: 'URL Path', value: request.originalUrl, copy: true },
                { label: 'Content Type', value: request.contentType || '—' },
                { label: 'Source IP', value: request.sourceIp || '—' },
                { label: 'Idempotency Key', value: request.idempotencyKey || '—', copy: Boolean(request.idempotencyKey) },
                { label: 'Retries Used', value: String(request.retryCount || 0) },
                { label: 'Received At', value: formatDateTime(request.receivedAt) },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
                  <dt className="text-xs text-slate-500 dark:text-slate-400 shrink-0">{row.label}</dt>
                  <dd className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs text-slate-900 dark:text-slate-100 truncate tabular-nums">
                      {row.value}
                    </span>
                    {row.copy && <CopyButton value={row.value} label="Copy" className="py-0.5 px-2 text-[11px]" />}
                  </dd>
                </div>
              ))}
            </dl>

            {request.errorMessage && (
              <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs text-red-700 dark:text-red-300 font-mono">
                {request.errorMessage}
              </div>
            )}
          </div>
        ) : activeTab === 'headers' ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sensitive headers (authorization, cookies, tokens, API keys) are automatically redacted.
              </p>
              <CopyButton value={JSON.stringify(request.headers || {}, null, 2)} label="Copy JSON" />
            </div>
            {headerEntries.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">No headers captured.</p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                {headerEntries.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2.5 text-xs">
                    <div className="font-mono font-medium text-slate-700 dark:text-slate-300 break-all">{k}</div>
                    <div className={`sm:col-span-2 font-mono break-all ${v === '[Redacted]' ? 'text-amber-700 dark:text-amber-400 italic' : 'text-slate-900 dark:text-slate-100'}`}>
                      {String(v)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'query' ? (
          queryEntries.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No query parameters were included with this request.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
              {queryEntries.map(([k, v]) => (
                <div key={k} className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2.5 text-xs">
                  <div className="font-mono font-medium text-slate-700 dark:text-slate-300 break-all">{k}</div>
                  <div className="sm:col-span-2 font-mono text-slate-900 dark:text-slate-100 break-all">
                    {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : activeTab === 'body' ? (
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {formattedBody.text ? (formattedBody.isJson ? 'Formatted JSON payload' : 'Raw text payload') : 'Empty payload'}
              </span>
              {formattedBody.text && <CopyButton value={formattedBody.text} label="Copy Body" />}
            </div>
            {formattedBody.text ? (
              <pre className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 overflow-x-auto whitespace-pre-wrap break-words">
                {formattedBody.text}
              </pre>
            ) : (
              <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                This request did not contain a body payload.
              </p>
            )}
          </div>
        ) : activeTab === 'response' ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              <span>Status: <strong className="font-mono text-slate-900 dark:text-slate-100">{request.destinationStatusCode ?? '—'}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Duration: <strong className="font-mono text-slate-900 dark:text-slate-100">{formatDuration(request.deliveryDuration)}</strong></span>
            </div>

            {request.errorMessage && (
              <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3.5 text-xs font-mono text-red-700 dark:text-red-300">
                {request.errorMessage}
              </div>
            )}

            {Object.keys(request.destinationResponseHeaders || {}).length > 0 && (
              <div>
                <h4 className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">Response Headers</h4>
                <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                  {Object.entries(request.destinationResponseHeaders).map(([k, v]) => (
                    <div key={k} className="grid grid-cols-1 sm:grid-cols-3 gap-2 py-2 text-xs">
                      <div className="font-mono text-slate-600 dark:text-slate-400 break-all">{k}</div>
                      <div className="sm:col-span-2 font-mono text-slate-900 dark:text-slate-100 break-all">{String(v)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-medium text-slate-700 dark:text-slate-300">Response Body</h4>
                {formattedResponse.text && <CopyButton value={formattedResponse.text} label="Copy Response" />}
              </div>
              {formattedResponse.text ? (
                <pre className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100 overflow-x-auto whitespace-pre-wrap break-words">
                  {formattedResponse.text}
                </pre>
              ) : (
                <p className="py-6 text-xs text-slate-500 dark:text-slate-400">
                  {request.forwardingStatus === 'Received'
                    ? 'Automatic forwarding was disabled when this request arrived.'
                    : 'No response body captured from the destination.'}
                </p>
              )}
            </div>
          </div>
        ) : (
          <div>
            {attempts.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
                No delivery attempts recorded yet. Click Replay to forward this request manually.
              </p>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-slate-200 dark:border-slate-800">
                {attempts.map((a) => (
                  <div key={a.id} className="py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-xs tabular-nums">
                        <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          Attempt #{a.attemptNumber}
                        </span>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span className="capitalize text-slate-600 dark:text-slate-300">
                          {a.attemptType === 'replay' ? 'Manual Replay' : a.attemptType === 'retry' ? 'Automatic Retry' : 'Initial Delivery'}
                        </span>
                      </div>
                      <StatusLabel status={a.status} />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums flex-wrap">
                      <span className="font-mono">HTTP {a.responseStatusCode ?? '—'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{formatDuration(a.duration)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateTime(a.createdAt)}</span>
                    </div>
                    {a.errorMessage && (
                      <p className="text-xs font-mono text-red-700 dark:text-red-400">{a.errorMessage}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

import { Request } from '../models/Request.js';
import { Endpoint } from '../models/Endpoint.js';
import { DeliveryAttempt } from '../models/DeliveryAttempt.js';
import { isValidObjectId, parsePagination } from '../utils/validators.js';
import { serializeRequest, executeForwardingWithRetry } from '../services/retryService.js';

const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']);
const ALLOWED_STATUSES = new Set(['Received', 'Pending', 'Forwarded', 'Failed']);

export async function listRequests(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { userId: req.user._id };

    if (typeof req.query.endpointId === 'string' && req.query.endpointId.trim()) {
      filter.endpointId = req.query.endpointId.trim();
    }

    if (typeof req.query.method === 'string') {
      const upper = req.query.method.trim().toUpperCase();
      if (ALLOWED_METHODS.has(upper)) {
        filter.method = upper;
      }
    }

    if (typeof req.query.status === 'string' && ALLOWED_STATUSES.has(req.query.status.trim())) {
      filter.forwardingStatus = req.query.status.trim();
    }

    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const escaped = req.query.search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ endpointId: regex }, { originalUrl: regex }, { errorMessage: regex }];
    }

    const [items, total] = await Promise.all([
      Request.find(filter).sort({ receivedAt: -1 }).skip(skip).limit(limit),
      Request.countDocuments(filter),
    ]);

    return res.json({
      requests: items.map(serializeRequest),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid request ID.' });
    }

    const requestDoc = await Request.findOne({ _id: id, userId: req.user._id });
    if (!requestDoc) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    const attempts = await DeliveryAttempt.find({ requestId: requestDoc._id, userId: req.user._id })
      .sort({ attemptNumber: -1 });

    return res.json({
      request: serializeRequest(requestDoc),
      attempts: attempts.map((a) => ({
        id: a._id.toString(),
        requestId: a.requestId.toString(),
        attemptNumber: a.attemptNumber,
        attemptType: a.attemptType,
        status: a.status,
        destinationUrl: a.destinationUrl,
        responseStatusCode: a.responseStatusCode,
        responseHeaders: a.responseHeaders || {},
        responseBody: a.responseBody || '',
        duration: a.duration,
        errorMessage: a.errorMessage || '',
        createdAt: a.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getRequestAttempts(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid request ID.' });
    }

    const requestDoc = await Request.findOne({ _id: id, userId: req.user._id }).select('_id');
    if (!requestDoc) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    const attempts = await DeliveryAttempt.find({ requestId: requestDoc._id, userId: req.user._id })
      .sort({ attemptNumber: -1 });

    return res.json({
      attempts: attempts.map((a) => ({
        id: a._id.toString(),
        requestId: a.requestId.toString(),
        attemptNumber: a.attemptNumber,
        attemptType: a.attemptType,
        status: a.status,
        destinationUrl: a.destinationUrl,
        responseStatusCode: a.responseStatusCode,
        responseHeaders: a.responseHeaders || {},
        responseBody: a.responseBody || '',
        duration: a.duration,
        errorMessage: a.errorMessage || '',
        createdAt: a.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function replayRequest(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid request ID.' });
    }

    const requestDoc = await Request.findOne({ _id: id, userId: req.user._id });
    if (!requestDoc) {
      return res.status(404).json({ message: 'Request not found.' });
    }

    const endpoint = await Endpoint.findOne({ endpointId: requestDoc.endpointId, userId: req.user._id });
    if (!endpoint) {
      return res.status(404).json({ message: 'Associated endpoint not found.' });
    }

    if (!endpoint.destinationUrl) {
      return res.status(400).json({ message: 'Configure a destination URL on this endpoint before replaying.' });
    }

    const result = await executeForwardingWithRetry({ endpoint, requestDoc, isReplay: true });

    const attempts = await DeliveryAttempt.find({ requestId: requestDoc._id, userId: req.user._id })
      .sort({ attemptNumber: -1 });

    return res.json({
      result,
      request: serializeRequest(requestDoc),
      attempts: attempts.map((a) => ({
        id: a._id.toString(),
        requestId: a.requestId.toString(),
        attemptNumber: a.attemptNumber,
        attemptType: a.attemptType,
        status: a.status,
        destinationUrl: a.destinationUrl,
        responseStatusCode: a.responseStatusCode,
        responseHeaders: a.responseHeaders || {},
        responseBody: a.responseBody || '',
        duration: a.duration,
        errorMessage: a.errorMessage || '',
        createdAt: a.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

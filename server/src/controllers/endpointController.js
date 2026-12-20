import { Endpoint } from '../models/Endpoint.js';
import { Request } from '../models/Request.js';
import { DeliveryAttempt } from '../models/DeliveryAttempt.js';
import { env } from '../config/env.js';
import { generateEndpointId } from '../utils/idGenerator.js';
import { validateDestinationUrl } from '../utils/ssrfGuard.js';
import { isNonEmptyString, isValidObjectId } from '../utils/validators.js';
import { emitDashboardStats } from '../services/retryService.js';

function serializeEndpoint(doc, requestCount = 0) {
  return {
    id: doc._id.toString(),
    endpointId: doc.endpointId,
    webhookUrl: `${env.publicBaseUrl}/hooks/${doc.endpointId}`,
    name: doc.name,
    description: doc.description || '',
    destinationUrl: doc.destinationUrl || '',
    isActive: doc.isActive,
    forwardingEnabled: doc.forwardingEnabled,
    maxRetries: doc.maxRetries ?? 3,
    requestCount,
    createdAt: doc.createdAt,
  };
}

export async function createEndpoint(req, res, next) {
  try {
    const { name, description = '', destinationUrl = '', forwardingEnabled = false, isActive = true, maxRetries = 3 } = req.body || {};

    if (!isNonEmptyString(name, 2, 100)) {
      return res.status(400).json({ message: 'Endpoint name must be between 2 and 100 characters.' });
    }

    const trimmedDest = typeof destinationUrl === 'string' ? destinationUrl.trim() : '';
    if (trimmedDest) {
      const check = await validateDestinationUrl(trimmedDest, { resolveDns: true });
      if (!check.valid) {
        return res.status(400).json({ message: check.reason });
      }
    }

    if (forwardingEnabled && !trimmedDest) {
      return res.status(400).json({ message: 'Provide a destination URL before enabling automatic forwarding.' });
    }

    const endpoint = await Endpoint.create({
      userId: req.user._id,
      endpointId: generateEndpointId(),
      name: name.trim(),
      description: typeof description === 'string' ? description.trim().slice(0, 300) : '',
      destinationUrl: trimmedDest,
      isActive: Boolean(isActive),
      forwardingEnabled: Boolean(forwardingEnabled && trimmedDest),
      maxRetries: Math.min(5, Math.max(0, Number.isFinite(Number(maxRetries)) ? Number(maxRetries) : 3)),
    });

    await emitDashboardStats(req.user._id.toString());
    return res.status(201).json({ endpoint: serializeEndpoint(endpoint, 0) });
  } catch (err) {
    next(err);
  }
}

export async function listEndpoints(req, res, next) {
  try {
    const endpoints = await Endpoint.find({ userId: req.user._id }).sort({ createdAt: -1 });
    const counts = await Request.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: '$endpointId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    return res.json({
      endpoints: endpoints.map((ep) => serializeEndpoint(ep, countMap.get(ep.endpointId) || 0)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getEndpoint(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid endpoint ID.' });
    }

    const endpoint = await Endpoint.findOne({ _id: id, userId: req.user._id });
    if (!endpoint) {
      return res.status(404).json({ message: 'Endpoint not found.' });
    }

    const requestCount = await Request.countDocuments({ userId: req.user._id, endpointId: endpoint.endpointId });
    return res.json({ endpoint: serializeEndpoint(endpoint, requestCount) });
  } catch (err) {
    next(err);
  }
}

export async function updateEndpoint(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid endpoint ID.' });
    }

    const endpoint = await Endpoint.findOne({ _id: id, userId: req.user._id });
    if (!endpoint) {
      return res.status(404).json({ message: 'Endpoint not found.' });
    }

    const { name, description, destinationUrl, isActive, forwardingEnabled, maxRetries } = req.body || {};

    if (name !== undefined) {
      if (!isNonEmptyString(name, 2, 100)) {
        return res.status(400).json({ message: 'Endpoint name must be between 2 and 100 characters.' });
      }
      endpoint.name = name.trim();
    }

    if (description !== undefined && typeof description === 'string') {
      endpoint.description = description.trim().slice(0, 300);
    }

    if (destinationUrl !== undefined) {
      const trimmedDest = typeof destinationUrl === 'string' ? destinationUrl.trim() : '';
      if (trimmedDest) {
        const check = await validateDestinationUrl(trimmedDest, { resolveDns: true });
        if (!check.valid) {
          return res.status(400).json({ message: check.reason });
        }
      }
      endpoint.destinationUrl = trimmedDest;
    }

    if (isActive !== undefined) {
      endpoint.isActive = Boolean(isActive);
    }

    if (forwardingEnabled !== undefined) {
      const enable = Boolean(forwardingEnabled);
      if (enable && !endpoint.destinationUrl) {
        return res.status(400).json({ message: 'Configure a destination URL before enabling forwarding.' });
      }
      endpoint.forwardingEnabled = enable;
    }

    if (maxRetries !== undefined) {
      const parsed = Number(maxRetries);
      if (Number.isFinite(parsed)) {
        endpoint.maxRetries = Math.min(5, Math.max(0, parsed));
      }
    }

    await endpoint.save();
    const requestCount = await Request.countDocuments({ userId: req.user._id, endpointId: endpoint.endpointId });
    return res.json({ endpoint: serializeEndpoint(endpoint, requestCount) });
  } catch (err) {
    next(err);
  }
}

export async function deleteEndpoint(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid endpoint ID.' });
    }

    const endpoint = await Endpoint.findOneAndDelete({ _id: id, userId: req.user._id });
    if (!endpoint) {
      return res.status(404).json({ message: 'Endpoint not found.' });
    }

    const requestIds = await Request.find({ userId: req.user._id, endpointId: endpoint.endpointId }).distinct('_id');
    if (requestIds.length > 0) {
      await DeliveryAttempt.deleteMany({ userId: req.user._id, requestId: { $in: requestIds } });
      await Request.deleteMany({ userId: req.user._id, _id: { $in: requestIds } });
    }

    await emitDashboardStats(req.user._id.toString());
    return res.json({ message: 'Endpoint deleted.' });
  } catch (err) {
    next(err);
  }
}

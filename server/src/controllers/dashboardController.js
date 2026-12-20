import { Endpoint } from '../models/Endpoint.js';
import { Request } from '../models/Request.js';
import { serializeRequest } from '../services/retryService.js';

export async function getDashboardStats(req, res, next) {
  try {
    const userId = req.user._id;
    const sevenDaysAgo = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const [totalEndpoints, totalRequests, forwardedCount, failedCount, recentRequests, dailyAgg] = await Promise.all([
      Endpoint.countDocuments({ userId }),
      Request.countDocuments({ userId }),
      Request.countDocuments({ userId, forwardingStatus: 'Forwarded' }),
      Request.countDocuments({ userId, forwardingStatus: 'Failed' }),
      Request.find({ userId }).sort({ receivedAt: -1 }).limit(8),
      Request.aggregate([
        { $match: { userId, receivedAt: { $gte: sevenDaysAgo } } },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: '%Y-%m-%d', date: '$receivedAt' } },
              status: '$forwardingStatus',
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const activityMap = new Map();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(sevenDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
      const key = d.toISOString().slice(0, 10);
      activityMap.set(key, { date: key, total: 0, forwarded: 0, failed: 0 });
    }

    for (const row of dailyAgg) {
      const bucket = activityMap.get(row._id.date);
      if (!bucket) continue;
      bucket.total += row.count;
      if (row._id.status === 'Forwarded') bucket.forwarded += row.count;
      if (row._id.status === 'Failed') bucket.failed += row.count;
    }

    return res.json({
      stats: {
        totalEndpoints,
        totalRequests,
        forwardedCount,
        failedCount,
      },
      activity: Array.from(activityMap.values()),
      recentRequests: recentRequests.map(serializeRequest),
    });
  } catch (err) {
    next(err);
  }
}

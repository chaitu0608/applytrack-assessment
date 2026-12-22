import mongoose from 'mongoose';
import Application, { STATUSES } from '../models/Application.js';
import ApiError from '../utils/ApiError.js';

const SORTS = {
  newest: { appliedDate: -1, _id: -1 },
  oldest: { appliedDate: 1, _id: 1 },
  company: { company: 1, _id: 1 },
  updated: { updatedAt: -1, _id: -1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Looks up an application that belongs to the current user. Returning 404 (not 403)
// for someone else's application avoids leaking which IDs exist.
async function findOwned(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw ApiError.badRequest('Invalid application id');
  const app = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!app) throw ApiError.notFound('Application not found');
  return app;
}

// GET /api/applications?status=&search=&sort=&page=&limit=
export async function listApplications(req, res) {
  const { status, search, sort, page, limit } = req.validatedQuery;
  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { location: rx }];
  }

  const [items, total] = await Promise.all([
    Application.find(filter).sort(SORTS[sort]).skip((page - 1) * limit).limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({ items, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

// GET /api/applications/stats
export async function getStats(req, res) {
  const rows = await Application.aggregate([
    { $match: { user: req.user._id } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  rows.forEach((r) => { byStatus[r._id] = r.count; });
  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);

  // "Response rate" = share of submitted applications that got past the applied stage.
  const submitted = total - byStatus.wishlist;
  const responded = byStatus.interview + byStatus.offer + byStatus.rejected;
  const responseRate = submitted ? Math.round((responded / submitted) * 100) : 0;

  // Dates are stored as midnight UTC, so "today" has to start at midnight UTC too.
  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const upcomingFollowUps = await Application.find({
    user: req.user._id,
    followUpDate: { $gte: startOfToday },
    status: { $nin: ['offer', 'rejected'] },
  })
    .sort({ followUpDate: 1 })
    .limit(5)
    .select('company role followUpDate status');

  res.json({ total, byStatus, responseRate, upcomingFollowUps });
}

// POST /api/applications
export async function createApplication(req, res) {
  const app = await Application.create({ ...req.body, user: req.user._id });
  res.status(201).json(app);
}

// GET /api/applications/:id
export async function getApplication(req, res) {
  res.json(await findOwned(req));
}

// PATCH /api/applications/:id
export async function updateApplication(req, res) {
  const app = await findOwned(req);
  app.set(req.body);
  await app.save();
  res.json(app);
}

// DELETE /api/applications/:id
export async function deleteApplication(req, res) {
  const app = await findOwned(req);
  await app.deleteOne();
  res.status(204).end();
}

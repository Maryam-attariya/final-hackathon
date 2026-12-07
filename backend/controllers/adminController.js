const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const User = require('../models/User');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { STATUS } = require('../config/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function buildFilter(q) {
  const f = {};
  if (Object.values(STATUS).includes(q.status)) f.status = q.status;
  if (typeof q.category === 'string' && q.category) f.category = q.category;
  if (typeof q.area === 'string' && q.area) f.area = q.area;
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.from || '') || /^\d{4}-\d{2}-\d{2}$/.test(q.to || '')) {
    f.scheduledDate = {};
    if (q.from) f.scheduledDate.$gte = q.from;
    if (q.to) f.scheduledDate.$lte = q.to;
  }
  if (typeof q.search === 'string' && q.search.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    f.$or = [{ trackingNo: rx }, { serviceName: rx }, { address: rx }];
  }
  return f;
}

// GET /api/admin/stats
exports.stats = asyncHandler(async (_req, res) => {
  const group = (field) => [{ $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 } }];
  const [byStatus, byCategory, byArea, revenue, revenueByDay, users, providers, totals] = await Promise.all([
    Booking.aggregate(group('status')),
    Booking.aggregate(group('category')),
    Booking.aggregate(group('area')),
    Payment.aggregate([{ $match: { status: 'success' } }, { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Payment.aggregate([
      { $match: { status: 'success' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, total: { $sum: '$amount' } } },
      { $sort: { _id: -1 } }, { $limit: 14 }, { $sort: { _id: 1 } },
    ]),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    ProviderProfile.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Booking.countDocuments(),
  ]);
  res.json({
    success: true,
    stats: {
      totalBookings: totals,
      byStatus, byCategory, byArea,
      revenue: { total: revenue[0]?.total || 0, payments: revenue[0]?.count || 0, note: 'Simulated wallet payments' },
      revenueByDay, users, providers,
    },
  });
});

// GET /api/admin/bookings?search=&status=&category=&area=&from=&to=
exports.bookings = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Number(req.query.limit) || 20);
  const filter = buildFilter(req.query);
  const [bookings, total] = await Promise.all([
    Booking.find(filter).populate('customer', 'name').populate('provider', 'name')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ success: true, bookings, total, page, pages: Math.ceil(total / limit) });
});

// GET /api/admin/export/bookings.csv  (same filters)
exports.exportCsv = asyncHandler(async (req, res) => {
  const bookings = await Booking.find(buildFilter(req.query)).populate('customer', 'name').populate('provider', 'name').sort({ createdAt: -1 }).limit(5000);
  // Prevent CSV/Excel formula injection from user-typed text.
  const cell = (v) => {
    let s = v === undefined || v === null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = ['TrackingNo', 'Service', 'Category', 'Area', 'Customer', 'Provider', 'Date', 'Slot', 'Status', 'Price', 'Payment'];
  const rows = bookings.map((b) => [
    b.trackingNo, b.serviceName, b.category, b.area, b.customer?.name, b.provider?.name,
    b.scheduledDate, b.slot, b.status, b.price, b.paymentStatus,
  ].map(cell).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="sahulat-bookings.csv"');
  res.send([header.join(','), ...rows].join('\n'));
});

// GET /api/admin/users
exports.users = asyncHandler(async (req, res) => {
  const filter = {};
  if (['customer', 'provider', 'admin'].includes(req.query.role)) filter.role = req.query.role;
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const users = await User.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, users });
});

// PATCH /api/admin/users/:id/active  { isActive }
exports.setActive = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) throw new ApiError(400, 'You cannot disable your own account');
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: Boolean(req.body.isActive) }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');
  res.json({ success: true, user });
});

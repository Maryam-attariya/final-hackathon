const Booking = require('../models/Booking');
const Service = require('../models/Service');
const ProviderProfile = require('../models/ProviderProfile');
const Counter = require('../models/Counter');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const QRCode = require('qrcode');
const { STATUS, TRANSITIONS, ROLES, AREAS, SLOTS, ACTIVE_STATUSES } = require('../config/constants');
const { notifyUser } = require('../utils/notify');
const { broadcastBookingUpdate } = require('../utils/bookingEvents');
const { emitToUser } = require('../config/socket');
const { freeSlots } = require('../utils/slots');

const populate = [
  { path: 'customer', select: 'name phone area' },
  { path: 'provider', select: 'name phone' },
  { path: 'service', select: 'name category minPrice maxPrice' },
];

// Ownership check used by every booking route.
function canAccess(user, booking) {
  const id = user._id.toString();
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.CUSTOMER) return booking.customer.toString() === id;
  if (user.role === ROLES.PROVIDER) return booking.provider && booking.provider.toString() === id;
  return false;
}

const idOf = (v) => (v && v._id ? v._id : v);

async function loadOwned(req) {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (!canAccess(req.user, { customer: idOf(booking.customer), provider: idOf(booking.provider) })) {
    // Providers may see an open (unassigned) request that matches their service
    throw new ApiError(403, 'You do not have access to this booking');
  }
  return booking;
}

async function verifiedProfile(userId) {
  const profile = await ProviderProfile.findOne({ user: userId });
  return profile && profile.status === 'verified' ? profile : null;
}

// POST /api/bookings   (customer)
exports.create = asyncHandler(async (req, res) => {
  const { serviceId, area, address, scheduledDate, slot, notes, providerId } = req.body;
  const service = await Service.findById(serviceId);
  if (!service || !service.isActive) throw new ApiError(400, 'Invalid service');
  if (!AREAS.includes(area)) throw new ApiError(400, 'Invalid area');
  if (!SLOTS.includes(slot)) throw new ApiError(400, 'Invalid time slot');
  if (!String(address || '').trim()) throw new ApiError(400, 'Address is required');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate || '')) throw new ApiError(400, 'Invalid date');
  const today = new Date().toISOString().slice(0, 10);
  if (scheduledDate < today) throw new ApiError(400, 'Date cannot be in the past');

  let provider = null;
  if (providerId) {
    const profile = await verifiedProfile(providerId);
    if (!profile || profile.service.toString() !== service._id.toString()) {
      throw new ApiError(400, 'Selected provider is not verified for this service');
    }
    if (!(await freeSlots(providerId, scheduledDate)).includes(slot)) {
      throw new ApiError(409, 'That provider is not free in the selected slot');
    }
    provider = providerId;
  }

  const year = new Date().getFullYear();
  const seq = await Counter.next(`booking-${year}`);
  const trackingNo = `SH-${year}-${String(seq).padStart(4, '0')}`;

  let booking;
  try {
    booking = await Booking.create({
      trackingNo,
      customer: req.user._id,
      provider,
      service: service._id,
      serviceName: service.name,
      category: service.category,
      area,
      address: String(address).trim(),
      scheduledDate,
      slot,
      notes,
      price: service.minPrice,
      slotLock: provider ? true : undefined,
      statusHistory: [{ status: STATUS.REQUESTED, by: req.user._id, byRole: req.user.role, note: 'Booking created' }],
    });
  } catch (err) {
    if (err.code === 11000 && provider) throw new ApiError(409, 'That provider just got booked for this slot');
    throw err;
  }

  // New-job alerts: the chosen provider, or all verified providers serving this service+area.
  let targets = [];
  if (provider) targets = [provider];
  else {
    const profiles = await ProviderProfile.find({ status: 'verified', service: service._id, areasServed: area }).select('user');
    targets = profiles.map((p) => p.user);
  }
  await Promise.all(targets.map((uid) => notifyUser(uid, {
    type: 'booking', title: 'New job request',
    message: `${service.name} in ${area} on ${scheduledDate} at ${slot} (${trackingNo})`, booking: booking._id,
  }).then(() => emitToUser(uid, 'booking:new', { _id: booking._id, trackingNo }))));

  broadcastBookingUpdate(booking);
  const full = await Booking.findById(booking._id).populate(populate);
  res.status(201).json({ success: true, booking: full });
});

// GET /api/bookings   (role scoped)
exports.list = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === ROLES.CUSTOMER) filter.customer = req.user._id;
  else if (req.user.role === ROLES.PROVIDER) filter.provider = req.user._id;
  if (STATUS && Object.values(STATUS).includes(req.query.status)) filter.status = req.query.status;
  const bookings = await Booking.find(filter).populate(populate).sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, bookings });
});

// GET /api/bookings/open   (verified provider: unassigned requests for their service & areas)
exports.open = asyncHandler(async (req, res) => {
  const profile = await verifiedProfile(req.user._id);
  if (!profile) throw new ApiError(403, 'Only verified providers can see open jobs');
  const bookings = await Booking.find({
    provider: null, status: STATUS.REQUESTED, service: profile.service, area: { $in: profile.areasServed },
  }).populate(populate).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, bookings });
});

// GET /api/bookings/:id
exports.get = asyncHandler(async (req, res) => {
  const found = await Booking.findById(req.params.id);
  if (!found) throw new ApiError(404, 'Booking not found');
  let allowed = canAccess(req.user, { customer: idOf(found.customer), provider: idOf(found.provider) });
  // allow a verified provider to preview an open request they could accept
  if (!allowed && req.user.role === ROLES.PROVIDER && !found.provider && found.status === STATUS.REQUESTED) {
    const profile = await verifiedProfile(req.user._id);
    allowed = Boolean(profile && profile.service.toString() === found.service.toString() && profile.areasServed.includes(found.area));
  }
  if (!allowed) throw new ApiError(403, 'You do not have access to this booking');
  const booking = await Booking.findById(found._id).populate(populate).populate('statusHistory.by', 'name');
  const payment = await Payment.findOne({ booking: found._id, status: 'success' }).select('receiptNo amount createdAt');
  res.json({ success: true, booking, payment });
});

// PATCH /api/bookings/:id/status   { status, note, price? }
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status: next, note, price } = req.body;
  if (!Object.values(STATUS).includes(next)) throw new ApiError(400, 'Invalid status');

  let booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');

  const role = req.user.role;
  const isAccept = next === STATUS.ACCEPTED;

  if (isAccept) {
    // Accepting an open job: provider must be verified and match service + area.
    if (role !== ROLES.PROVIDER) throw new ApiError(403, 'Only providers can accept jobs');
    const profile = await verifiedProfile(req.user._id);
    if (!profile) throw new ApiError(403, 'Only verified providers can accept jobs');
    const assignedToMe = booking.provider && booking.provider.toString() === req.user._id.toString();
    if (booking.provider && !assignedToMe) throw new ApiError(403, 'This job belongs to another provider');
    if (!booking.provider && (profile.service.toString() !== booking.service.toString() || !profile.areasServed.includes(booking.area))) {
      throw new ApiError(403, 'This job does not match your service or area');
    }
  } else if (!canAccess(req.user, { customer: idOf(booking.customer), provider: idOf(booking.provider) })) {
    throw new ApiError(403, 'You do not have access to this booking');
  }

  const allowedRoles = TRANSITIONS[booking.status]?.[next];
  if (!allowedRoles) throw new ApiError(400, `Cannot move from "${booking.status}" to "${next}"`);
  if (!allowedRoles.includes(role)) throw new ApiError(403, `Your role cannot set status "${next}"`);

  if (isAccept) {
    const service = await Service.findById(booking.service);
    let finalPrice = booking.price;
    if (price !== undefined && price !== '') {
      finalPrice = Number(price);
      if (!Number.isFinite(finalPrice) || finalPrice < service.minPrice || finalPrice > service.maxPrice) {
        throw new ApiError(400, `Price must be between PKR ${service.minPrice} and ${service.maxPrice}`);
      }
    }
    // Atomic claim: only succeeds if still unassigned/requested -> two providers can't both accept.
    const claimed = await Booking.findOneAndUpdate(
      {
        _id: booking._id, status: STATUS.REQUESTED,
        $or: [{ provider: null }, { provider: req.user._id }],
      },
      { $set: { provider: req.user._id, price: finalPrice, slotLock: true } },
      { new: true }
    ).catch((err) => {
      if (err.code === 11000) throw new ApiError(409, 'You already have a job in this slot');
      throw err;
    });
    if (!claimed) throw new ApiError(409, 'Job is no longer available');
    booking = await Booking.findById(claimed._id); // reload so history snapshot is fresh
  }

  booking.status = next;
  booking.statusHistory.push({ status: next, by: req.user._id, byRole: role, note: note ? String(note).slice(0, 300) : undefined });
  if (!ACTIVE_STATUSES.includes(next)) booking.slotLock = undefined; // free the slot (Completed / Cancelled)
  await booking.save();

  const msg = `${booking.trackingNo} is now "${next}"`;
  await Promise.all([
    role !== ROLES.CUSTOMER && notifyUser(booking.customer, { type: 'status', title: `Booking ${next}`, message: msg, booking: booking._id }),
    role !== ROLES.PROVIDER && booking.provider && notifyUser(booking.provider, { type: 'status', title: `Booking ${next}`, message: msg, booking: booking._id }),
  ].filter(Boolean));

  broadcastBookingUpdate(booking);
  const full = await Booking.findById(booking._id).populate(populate).populate('statusHistory.by', 'name');
  res.json({ success: true, booking: full });
});

// GET /api/bookings/:id/receipt
exports.receipt = asyncHandler(async (req, res) => {
  const found = await loadOwned(req);
  const payment = await Payment.findOne({ booking: found._id, status: 'success' });
  if (!payment) throw new ApiError(404, 'No receipt yet: this booking is not paid');
  const booking = await Booking.findById(found._id).populate(populate);
  const trackingUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/track/${booking.trackingNo}`;
  const qr = await QRCode.toDataURL(trackingUrl, { margin: 1, width: 220 });
  res.json({ success: true, booking, payment, trackingUrl, qr });
});

// GET /api/public/track/:trackingNo   (no login; limited info only)
exports.publicTrack = asyncHandler(async (req, res) => {
  const b = await Booking.findOne({ trackingNo: String(req.params.trackingNo).toUpperCase() });
  if (!b) throw new ApiError(404, 'Tracking number not found');
  res.json({
    success: true,
    tracking: {
      trackingNo: b.trackingNo, serviceName: b.serviceName, category: b.category, area: b.area,
      scheduledDate: b.scheduledDate, slot: b.slot, status: b.status,
      history: b.statusHistory.map((h) => ({ status: h.status, at: h.at })),
    },
  });
});

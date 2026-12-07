const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const ProviderProfile = require('../models/ProviderProfile');
const Service = require('../models/Service');
const Availability = require('../models/Availability');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { cloudinary, cloudinaryEnabled } = require('../config/cloudinary');
const { notifyUser } = require('../utils/notify');
const { emitToRole } = require('../config/socket');
const { freeSlots } = require('../utils/slots');
const { SLOTS, AREAS, DOC_TYPES } = require('../config/constants');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

async function storeFile(file) {
  if (cloudinaryEnabled) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'sahulat/provider-docs', resource_type: 'auto' },
        (err, r) => (err ? reject(err) : resolve(r))
      );
      stream.end(file.buffer);
    });
    return { storage: 'cloudinary', url: result.secure_url };
  }
  const ext = { 'application/pdf': '.pdf', 'image/jpeg': '.jpg', 'image/png': '.png' }[file.mimetype];
  const name = `${crypto.randomBytes(16).toString('hex')}${ext}`;
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.promises.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
  return { storage: 'local', filePath: name };
}

// POST /api/providers/apply  (provider only, multipart)
exports.apply = asyncHandler(async (req, res) => {
  const { serviceId, areasServed, yearsExperience, bio, docTypes } = req.body;
  const service = await Service.findById(serviceId);
  if (!service) throw new ApiError(400, 'Choose a valid service');

  let areas = areasServed;
  if (typeof areas === 'string') areas = areas.split(',').map((a) => a.trim()).filter(Boolean);
  if (!Array.isArray(areas) || !areas.length) throw new ApiError(400, 'Select at least one area');
  areas = areas.filter((a) => AREAS.includes(a));
  if (!areas.length) throw new ApiError(400, 'Invalid areas');

  if (!req.files || !req.files.length) throw new ApiError(400, 'Upload at least one document (CNIC or certificate)');

  const types = [].concat(docTypes || []);
  const documents = [];
  for (let i = 0; i < req.files.length; i += 1) {
    const f = req.files[i];
    const stored = await storeFile(f);
    documents.push({
      type: DOC_TYPES.includes(types[i]) ? types[i] : 'Other',
      originalName: f.originalname.slice(0, 120),
      mimeType: f.mimetype,
      size: f.size,
      ...stored,
    });
  }

  let profile = await ProviderProfile.findOne({ user: req.user._id });
  if (profile && profile.status === 'verified') throw new ApiError(409, 'You are already verified');

  const data = {
    service: service._id, areasServed: areas, yearsExperience: Number(yearsExperience) || 0,
    bio, status: 'pending', rejectionReason: undefined,
  };
  if (profile) {
    Object.assign(profile, data);
    profile.documents.push(...documents);
    await profile.save();
  } else {
    profile = await ProviderProfile.create({ user: req.user._id, ...data, documents });
  }

  emitToRole('admin', 'provider:applied', { profileId: profile._id, name: req.user.name });
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  await Promise.all(admins.map((a) => notifyUser(a._id, {
    type: 'provider', title: 'New provider application', message: `${req.user.name} applied as ${service.name}`,
  })));

  res.status(201).json({ success: true, profile });
});

// GET /api/providers/me
exports.mine = asyncHandler(async (req, res) => {
  const profile = await ProviderProfile.findOne({ user: req.user._id }).populate('service');
  res.json({ success: true, profile });
});

// GET /api/providers  (public to logged in users, verified only)
exports.listVerified = asyncHandler(async (req, res) => {
  const filter = { status: 'verified' };
  if (req.query.serviceId) filter.service = req.query.serviceId;
  if (typeof req.query.area === 'string' && req.query.area) filter.areasServed = req.query.area;
  const profiles = await ProviderProfile.find(filter)
    .populate('user', 'name')
    .populate('service', 'name category')
    .select('-documents')
    .sort({ ratingAvg: -1 })
    .limit(50);
  res.json({
    success: true,
    providers: profiles.map((p) => ({
      _id: p._id, userId: p.user?._id, name: p.user?.name, service: p.service, areasServed: p.areasServed,
      yearsExperience: p.yearsExperience, bio: p.bio, ratingAvg: p.ratingAvg, ratingCount: p.ratingCount, verified: true,
    })),
  });
});

// GET /api/providers/:userId/slots?date=YYYY-MM-DD
exports.slots = asyncHandler(async (req, res) => {
  const { date } = req.query;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new ApiError(400, 'date=YYYY-MM-DD is required');
  res.json({ success: true, slots: await freeSlots(req.params.userId, date) });
});

// GET /api/providers/me/availability?from=YYYY-MM-DD
exports.myAvailability = asyncHandler(async (req, res) => {
  const from = /^\d{4}-\d{2}-\d{2}$/.test(req.query.from || '') ? req.query.from : new Date().toISOString().slice(0, 10);
  const rows = await Availability.find({ provider: req.user._id, date: { $gte: from } }).sort({ date: 1, slot: 1 });
  res.json({ success: true, availability: rows });
});

// PUT /api/providers/me/availability  { date, slots: [] }  (replaces the day)
exports.setAvailability = asyncHandler(async (req, res) => {
  const { date, slots } = req.body;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new ApiError(400, 'Invalid date');
  if (!Array.isArray(slots) || slots.some((s) => !SLOTS.includes(s))) throw new ApiError(400, 'Invalid slots');
  const profile = await ProviderProfile.findOne({ user: req.user._id });
  if (!profile || profile.status !== 'verified') throw new ApiError(403, 'Only verified providers can set availability');
  await Availability.deleteMany({ provider: req.user._id, date });
  if (slots.length) {
    await Availability.insertMany([...new Set(slots)].map((slot) => ({ provider: req.user._id, date, slot })));
  }
  res.json({ success: true });
});

// ---- Admin ----
// GET /api/providers/admin/all?status=pending
exports.adminList = asyncHandler(async (req, res) => {
  const filter = {};
  if (['pending', 'verified', 'rejected'].includes(req.query.status)) filter.status = req.query.status;
  const profiles = await ProviderProfile.find(filter)
    .populate('user', 'name email phone')
    .populate('service', 'name category')
    .sort({ createdAt: -1 });
  res.json({ success: true, profiles });
});

async function decide(req, res, status) {
  const profile = await ProviderProfile.findById(req.params.id).populate('service', 'name');
  if (!profile) throw new ApiError(404, 'Provider not found');
  if (status === 'rejected' && !String(req.body.reason || '').trim()) throw new ApiError(400, 'A rejection reason is required');
  profile.status = status;
  profile.verifiedBy = req.user._id;
  if (status === 'verified') {
    profile.verifiedAt = new Date();
    profile.rejectionReason = undefined;
  } else {
    profile.rejectionReason = String(req.body.reason).slice(0, 300);
  }
  await profile.save();
  await notifyUser(profile.user, {
    type: 'provider',
    title: status === 'verified' ? 'You are verified!' : 'Application rejected',
    message: status === 'verified'
      ? 'Your documents were approved. You can now receive jobs.'
      : `Reason: ${profile.rejectionReason}`,
  });
  res.json({ success: true, profile });
}

exports.verify = asyncHandler((req, res) => decide(req, res, 'verified'));
exports.reject = asyncHandler((req, res) => decide(req, res, 'rejected'));

// GET /api/providers/:id/documents/:index  (owner or admin only)
exports.document = asyncHandler(async (req, res) => {
  const profile = await ProviderProfile.findById(req.params.id);
  if (!profile) throw new ApiError(404, 'Provider not found');
  const isOwner = profile.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') throw new ApiError(403, 'Not allowed');
  const doc = profile.documents[Number(req.params.index)];
  if (!doc) throw new ApiError(404, 'Document not found');
  if (doc.storage === 'cloudinary') return res.redirect(doc.url);
  const full = path.join(UPLOAD_DIR, path.basename(doc.filePath));
  res.setHeader('Content-Type', doc.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${doc.originalName.replace(/"/g, '')}"`);
  return res.sendFile(full);
});

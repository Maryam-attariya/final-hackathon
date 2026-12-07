const mongoose = require('mongoose');
const { STATUS } = require('../config/constants');

// One entry per status change. Append-only: see the pre-save guard below.
const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: Object.values(STATUS), required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byRole: String,
    note: { type: String, maxlength: 300 },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    trackingNo: { type: String, required: true, unique: true }, // SH-2026-0001
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: String,
    category: { type: String, index: true },
    area: { type: String, required: true, index: true },
    address: { type: String, required: true, maxlength: 250 },
    scheduledDate: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    slot: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
    notes: { type: String, maxlength: 500 },
    price: { type: Number, required: true, min: 0 },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    reviewed: { type: Boolean, default: false },
    status: { type: String, enum: Object.values(STATUS), default: STATUS.REQUESTED, index: true },
    statusHistory: { type: [historySchema], default: [] },
    // true only while a provider is assigned and the job is active -> prevents double booking a slot
    slotLock: { type: Boolean },
  },
  { timestamps: true }
);

bookingSchema.index(
  { provider: 1, scheduledDate: 1, slot: 1 },
  { unique: true, partialFilterExpression: { slotLock: true } }
);

// Keep a snapshot of history when a document is loaded so we can refuse edits to old entries.
bookingSchema.post('init', function () {
  this.$locals.historySnapshot = this.statusHistory.map((h) =>
    JSON.stringify({ s: h.status, by: h.by && h.by.toString(), r: h.byRole, n: h.note, at: h.at && h.at.getTime() })
  );
});

bookingSchema.pre('save', function (next) {
  if (this.isNew) return next();
  const snap = this.$locals.historySnapshot;
  if (!snap || !this.isModified('statusHistory')) return next();
  const current = this.statusHistory.map((h) =>
    JSON.stringify({ s: h.status, by: h.by && h.by.toString(), r: h.byRole, n: h.note, at: h.at && h.at.getTime() })
  );
  const untouched = snap.every((entry, i) => current[i] === entry);
  if (!untouched || current.length < snap.length) {
    return next(new Error('Booking status history is immutable and can only be appended to'));
  }
  next();
});

// Block history rewrites through query helpers as well.
function blockHistoryUpdates(next) {
  const update = this.getUpdate() || {};
  const touches = (obj) => obj && Object.keys(obj).some((k) => k.startsWith('statusHistory'));
  const forbidden = touches(update) || touches(update.$set) || touches(update.$unset) || touches(update.$pull);
  if (forbidden) return next(new Error('Booking status history is immutable'));
  next();
}
['updateOne', 'updateMany', 'findOneAndUpdate'].forEach((op) => bookingSchema.pre(op, blockHistoryUpdates));

module.exports = mongoose.model('Booking', bookingSchema);

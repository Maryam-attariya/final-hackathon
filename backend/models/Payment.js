const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1 },
    method: { type: String, default: 'wallet' },
    status: { type: String, enum: ['pending', 'success', 'failed'], default: 'pending' },
    idempotencyKey: { type: String, required: true },
    receiptNo: { type: String, required: true, unique: true },
    // true while pending or success -> at most one live payment per booking
    bookingLock: { type: Boolean },
  },
  { timestamps: true }
);

// Same customer + same key => same payment (retry safe)
paymentSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });
paymentSchema.index({ booking: 1 }, { unique: true, partialFilterExpression: { bookingLock: true } });

module.exports = mongoose.model('Payment', paymentSchema);

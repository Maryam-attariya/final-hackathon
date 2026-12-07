const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { STATUS } = require('../config/constants');
const { ensureWallet } = require('../utils/wallet');
const { notifyUser } = require('../utils/notify');
const { broadcastBookingUpdate } = require('../utils/bookingEvents');

const receiptNumber = () => `RC-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

// POST /api/bookings/:id/pay      header: Idempotency-Key: <uuid>
// Retrying with the same key never charges twice: it returns the original result.
exports.pay = asyncHandler(async (req, res) => {
  const key = req.get('Idempotency-Key');
  if (!key || key.length < 8 || key.length > 100) throw new ApiError(400, 'Idempotency-Key header (8-100 chars) is required');

  // 1) Replay: same customer + same key -> return the stored outcome.
  const existing = await Payment.findOne({ customer: req.user._id, idempotencyKey: key });
  if (existing) {
    if (existing.booking.toString() !== req.params.id) throw new ApiError(422, 'Idempotency-Key was already used for a different booking');
    if (existing.status === 'pending') throw new ApiError(409, 'Payment is still being processed');
    if (existing.status === 'failed') throw new ApiError(402, 'The earlier attempt with this key failed. Use a new Idempotency-Key to retry');
    return res.status(200).json({ success: true, replayed: true, payment: existing });
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.customer.toString() !== req.user._id.toString()) throw new ApiError(403, 'This is not your booking');
  if (booking.status === STATUS.CANCELLED) throw new ApiError(400, 'Cancelled bookings cannot be paid');
  if (!booking.provider || booking.status === STATUS.REQUESTED) throw new ApiError(400, 'You can pay once a provider has accepted');
  if (booking.paymentStatus === 'paid') throw new ApiError(409, 'This booking is already paid');

  await ensureWallet(req.user._id);

  // 2) Reserve the payment. Unique indexes make a concurrent duplicate fail here.
  let payment;
  try {
    payment = await Payment.create({
      booking: booking._id, customer: req.user._id, amount: booking.price,
      idempotencyKey: key, receiptNo: receiptNumber(), status: 'pending', bookingLock: true,
    });
  } catch (err) {
    if (err.code === 11000) {
      if (err.keyPattern?.idempotencyKey) {
        const again = await Payment.findOne({ customer: req.user._id, idempotencyKey: key });
        if (again && again.status === 'success') return res.status(200).json({ success: true, replayed: true, payment: again });
        throw new ApiError(409, 'Payment is still being processed');
      }
      throw new ApiError(409, 'This booking is already paid or being paid');
    }
    throw err;
  }

  // 3) Debit atomically: only if the balance is enough, so it can never go negative.
  const wallet = await Wallet.findOneAndUpdate(
    { user: req.user._id, balance: { $gte: payment.amount } },
    { $inc: { balance: -payment.amount } },
    { new: true }
  );
  if (!wallet) {
    payment.status = 'failed';
    payment.bookingLock = undefined;
    await payment.save();
    throw new ApiError(402, 'Insufficient wallet balance');
  }

  try {
    await WalletTransaction.create({
      user: req.user._id, type: 'payment', amount: -payment.amount, balanceAfter: wallet.balance,
      payment: payment._id, note: `Payment for ${booking.trackingNo}`,
    });
    payment.status = 'success';
    await payment.save();
    booking.paymentStatus = 'paid';
    await booking.save();
  } catch (err) {
    // Compensate so the customer is never charged for a payment that did not complete.
    await Wallet.updateOne({ user: req.user._id }, { $inc: { balance: payment.amount } });
    payment.status = 'failed';
    payment.bookingLock = undefined;
    await payment.save().catch(() => {});
    throw err;
  }

  await notifyUser(booking.provider, {
    type: 'payment', title: 'Payment received',
    message: `${booking.trackingNo}: PKR ${payment.amount} paid by the customer`, booking: booking._id,
  });
  broadcastBookingUpdate(booking);

  res.status(201).json({ success: true, replayed: false, payment, balance: wallet.balance });
});

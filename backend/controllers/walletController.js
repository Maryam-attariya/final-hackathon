
const mongoose = require('mongoose');
const crypto = require('crypto');

const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { ensureWallet } = require('../utils/wallet');

// Get wallet and recent transactions
exports.get = asyncHandler(async (req, res) => {
  const wallet = await ensureWallet(req.user._id);

  const transactions = await WalletTransaction.find({
    user: req.user._id,
  })
    .sort({ createdAt: -1 })
    .limit(50);

  res.json({
    success: true,
    wallet,
    transactions,
  });
});

// Simulated wallet top-up
exports.topup = asyncHandler(async (req, res) => {
  const amount = Number(req.body.amount);

  if (!Number.isInteger(amount) || amount < 100 || amount > 100000) {
    throw new ApiError(
      400,
      'Top-up must be a whole amount between PKR 100 and 100,000'
    );
  }

  await ensureWallet(req.user._id);

  const wallet = await Wallet.findOneAndUpdate(
    { user: req.user._id },
    { $inc: { balance: amount } },
    { new: true }
  );

  await WalletTransaction.create({
    user: req.user._id,
    type: 'topup',
    amount,
    balanceAfter: wallet.balance,
    note: 'Simulated top-up',
  });

  res.json({
    success: true,
    wallet,
  });
});

// Pay for a booking using wallet
exports.payForBooking = asyncHandler(async (req, res) => {
  const { bookingId } = req.params;

  const idempotencyKey = String(
    req.get('Idempotency-Key') || req.body.idempotencyKey || ''
  ).trim();

  if (!idempotencyKey || idempotencyKey.length > 150) {
    throw new ApiError(
      400,
      'A valid Idempotency-Key is required'
    );
  }

  // Ensure the customer has a wallet
  await ensureWallet(req.user._id);

  const session = await mongoose.startSession();

  let resultPayment;
  let resultWallet;
  let resultBooking;
  let alreadyProcessed = false;

  try {
    await session.withTransaction(async () => {
      // Check whether this request was already processed
      const existingPayment = await Payment.findOne({
        customer: req.user._id,
        idempotencyKey,
      }).session(session);

      if (existingPayment) {
        if (existingPayment.booking.toString() !== bookingId) {
          throw new ApiError(
            409,
            'This Idempotency-Key was already used for another booking'
          );
        }

        if (existingPayment.status !== 'success') {
          throw new ApiError(
            409,
            'This payment is not completed'
          );
        }

        resultPayment = existingPayment;
        resultWallet = await Wallet.findOne({
          user: req.user._id,
        }).session(session);

        resultBooking = await Booking.findById(bookingId).session(session);

        alreadyProcessed = true;
        return;
      }

      // Find booking belonging to the logged-in customer
      const booking = await Booking.findOne({
        _id: bookingId,
        customer: req.user._id,
      }).session(session);

      if (!booking) {
        throw new ApiError(404, 'Booking not found');
      }

      if (booking.paymentStatus === 'paid') {
        throw new ApiError(409, 'This booking has already been paid');
      }

      const amount = Number(booking.price);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new ApiError(400, 'Invalid booking amount');
      }

      // Create payment record inside the transaction
      const receiptNo =
        'SH-PAY-' +
        Date.now() +
        '-' +
        crypto.randomBytes(4).toString('hex').toUpperCase();

      const [payment] = await Payment.create(
        [
          {
            booking: booking._id,
            customer: req.user._id,
            amount,
            method: 'wallet',
            status: 'pending',
            idempotencyKey,
            receiptNo,
            bookingLock: true,
          },
        ],
        { session }
      );

      // Deduct balance only if sufficient funds exist
      const wallet = await Wallet.findOneAndUpdate(
        {
          user: req.user._id,
          balance: { $gte: amount },
        },
        {
          $inc: { balance: -amount },
        },
        {
          new: true,
          session,
        }
      );

      if (!wallet) {
        throw new ApiError(400, 'Insufficient wallet balance');
      }

      // Mark payment successful
      payment.status = 'success';
      await payment.save({ session });

      // Mark booking as paid
      booking.paymentStatus = 'paid';
      await booking.save({ session });

      // Save wallet transaction
      await WalletTransaction.create(
        [
          {
            user: req.user._id,
            type: 'payment',
            amount: -amount,
            balanceAfter: wallet.balance,
            payment: payment._id,
            note: `Payment for booking ${booking.trackingNo}`,
          },
        ],
        { session }
      );

      resultPayment = payment;
      resultWallet = wallet;
      resultBooking = booking;
    });

    res.json({
      success: true,
      message: alreadyProcessed
        ? 'Payment was already completed'
        : 'Booking payment successful',
      payment: resultPayment,
      wallet: resultWallet,
      booking: resultBooking,
      receipt: {
        receiptNo: resultPayment.receiptNo,
        trackingNo: resultBooking.trackingNo,
        amount: resultPayment.amount,
        method: resultPayment.method,
        status: resultPayment.status,
        date: resultPayment.createdAt,
      },
    });
  } catch (error) {
    // Handle duplicate requests or simultaneous payment attempts
    if (error.code === 11000) {
      const existing = await Payment.findOne({
        customer: req.user._id,
        idempotencyKey,
        status: 'success',
      });

      if (existing && existing.booking.toString() === bookingId) {
        const [wallet, booking] = await Promise.all([
          Wallet.findOne({ user: req.user._id }),
          Booking.findById(bookingId),
        ]);

        return res.json({
          success: true,
          message: 'Payment was already completed',
          payment: existing,
          wallet,
          booking,
          receipt: {
            receiptNo: existing.receiptNo,
            trackingNo: booking.trackingNo,
            amount: existing.amount,
            method: existing.method,
            status: existing.status,
            date: existing.createdAt,
          },
        });
      }

      throw new ApiError(
        409,
        'This booking already has a payment or another payment request is being processed'
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
});

// Get payment receipt for a booking
exports.getPaymentReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({
    booking: req.params.bookingId,
    customer: req.user._id,
    status: 'success',
  });

  if (!payment) {
    throw new ApiError(404, 'Payment receipt not found');
  }

  const booking = await Booking.findOne({
    _id: req.params.bookingId,
    customer: req.user._id,
  });

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  res.json({
    success: true,
    receipt: {
      receiptNo: payment.receiptNo,
      trackingNo: booking.trackingNo,
      serviceName: booking.serviceName,
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
      date: payment.createdAt,
      area: booking.area,
      scheduledDate: booking.scheduledDate,
      slot: booking.slot,
    },
  });
});

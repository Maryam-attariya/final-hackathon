const Review = require('../models/Review');
const Booking = require('../models/Booking');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { STATUS } = require('../config/constants');
const { notifyUser } = require('../utils/notify');

// POST /api/bookings/:id/review   (customer, completed bookings only, once)
exports.create = asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new ApiError(400, 'Rating must be 1 to 5');
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.customer.toString() !== req.user._id.toString()) throw new ApiError(403, 'This is not your booking');
  if (booking.status !== STATUS.COMPLETED) throw new ApiError(400, 'You can review only completed bookings');
  if (booking.reviewed) throw new ApiError(409, 'Already reviewed');

  const review = await Review.create({
    booking: booking._id, customer: req.user._id, provider: booking.provider, rating,
    comment: String(req.body.comment || '').slice(0, 500),
  });
  await Booking.updateOne({ _id: booking._id }, { $set: { reviewed: true } });

  // Rating aggregation
  const [agg] = await Review.aggregate([
    { $match: { provider: booking.provider } },
    { $group: { _id: '$provider', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  await ProviderProfile.updateOne(
    { user: booking.provider },
    { ratingAvg: Math.round(agg.avg * 100) / 100, ratingCount: agg.count }
  );
  await notifyUser(booking.provider, {
    type: 'review', title: 'New review', message: `${rating}/5 for ${booking.trackingNo}`, booking: booking._id,
  });
  res.status(201).json({ success: true, review });
});

// GET /api/reviews/provider/:userId
exports.forProvider = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ provider: req.params.userId }).populate('customer', 'name').sort({ createdAt: -1 }).limit(30);
  res.json({ success: true, reviews });
});

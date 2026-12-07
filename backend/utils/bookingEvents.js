const { emitToUser, emitToRole } = require('../config/socket');

function summary(b) {
  return {
    _id: b._id,
    trackingNo: b.trackingNo,
    status: b.status,
    paymentStatus: b.paymentStatus,
    provider: b.provider && b.provider._id ? b.provider._id : b.provider,
    customer: b.customer && b.customer._id ? b.customer._id : b.customer,
    updatedAt: b.updatedAt,
  };
}

// Live update for everyone who may look at this booking.
function broadcastBookingUpdate(booking) {
  const payload = summary(booking);
  emitToUser(payload.customer, 'booking:updated', payload);
  if (payload.provider) emitToUser(payload.provider, 'booking:updated', payload);
  emitToRole('admin', 'booking:updated', payload);
}

module.exports = { broadcastBookingUpdate };

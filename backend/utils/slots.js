const Availability = require('../models/Availability');
const Booking = require('../models/Booking');
const { SLOTS } = require('../config/constants');

// Free slots for a provider on a date: opened slots (or defaults) minus slots held by active bookings.
async function freeSlots(providerUserId, date) {
  const opened = await Availability.find({ provider: providerUserId, date }).select('slot');
  const base = opened.length ? opened.map((o) => o.slot).sort() : SLOTS;
  const taken = await Booking.find({
    provider: providerUserId, scheduledDate: date, slotLock: true,
  }).select('slot');
  const takenSet = new Set(taken.map((t) => t.slot));
  return base.filter((s) => !takenSet.has(s));
}

module.exports = { freeSlots };

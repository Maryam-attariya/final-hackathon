const mongoose = require('mongoose');

// A slot a provider has opened for a given date. If a provider has no rows for a date, default slots apply.
const availabilitySchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
  slot: { type: String, required: true, match: /^\d{2}:\d{2}$/ },
});

availabilitySchema.index({ provider: 1, date: 1, slot: 1 }, { unique: true });

module.exports = mongoose.model('Availability', availabilitySchema);

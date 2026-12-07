const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // S001 ...
    category: { type: String, required: true, index: true },
    name: { type: String, required: true },
    minPrice: { type: Number, required: true, min: 0 },
    maxPrice: { type: Number, required: true, min: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);

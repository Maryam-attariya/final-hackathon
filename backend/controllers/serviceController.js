const Service = require('../models/Service');
const asyncHandler = require('../utils/asyncHandler');
const { AREAS, SLOTS } = require('../config/constants');

exports.list = asyncHandler(async (req, res) => {
  const filter = { isActive: true };
  if (typeof req.query.category === 'string') filter.category = req.query.category;
  const services = await Service.find(filter).sort({ code: 1 });
  res.json({ success: true, services, areas: AREAS, slots: SLOTS });
});

const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');

module.exports = (...params) => (req, _res, next) => {
  for (const p of params.length ? params : ['id']) {
    if (req.params[p] && !mongoose.isValidObjectId(req.params[p])) {
      return next(new ApiError(400, `Invalid ${p}`));
    }
  }
  next();
};

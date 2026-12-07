const multer = require('multer');
const ApiError = require('../utils/ApiError');

const ALLOWED = ['application/pdf', 'image/jpeg', 'image/png'];

// Memory storage: the controller decides where the file goes (Cloudinary or local uploads/).
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.includes(file.mimetype)) return cb(new ApiError(400, 'Only PDF, JPG or PNG files are allowed'));
    cb(null, true);
  },
});

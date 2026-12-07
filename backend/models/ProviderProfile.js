const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  type: { type: String, enum: ['CNIC', 'Certificate', 'Other'], default: 'Other' },
  originalName: String,
  mimeType: String,
  size: Number,
  storage: { type: String, enum: ['local', 'cloudinary'], required: true },
  url: String, // cloudinary secure url
  filePath: String, // local file name inside uploads/
  uploadedAt: { type: Date, default: Date.now },
});

const providerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    areasServed: [{ type: String }],
    yearsExperience: { type: Number, min: 0, max: 60, default: 0 },
    bio: { type: String, maxlength: 500 },
    documents: [documentSchema],
    status: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
    rejectionReason: String,
    verifiedAt: Date,
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

providerProfileSchema.virtual('verified').get(function () {
  return this.status === 'verified';
});
providerProfileSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('ProviderProfile', providerProfileSchema);

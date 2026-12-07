const mongoose = require('mongoose');

const txSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['topup', 'payment', 'refund', 'welcome'], required: true },
    amount: { type: Number, required: true }, // positive = credit, negative = debit
    balanceAfter: { type: Number, required: true },
    payment: { type: mongoose.Schema.Types.ObjectId, ref: 'Payment' },
    note: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('WalletTransaction', txSchema);

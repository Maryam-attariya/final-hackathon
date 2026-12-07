const Wallet = require('../models/Wallet');
const WalletTransaction = require('../models/WalletTransaction');

async function ensureWallet(userId, welcome = 0) {
  let wallet = await Wallet.findOne({ user: userId });
  if (wallet) return wallet;
  try {
    wallet = await Wallet.create({ user: userId, balance: welcome });
    if (welcome > 0) {
      await WalletTransaction.create({
        user: userId, type: 'welcome', amount: welcome, balanceAfter: welcome, note: 'Simulated welcome balance',
      });
    }
  } catch (err) {
    if (err.code === 11000) wallet = await Wallet.findOne({ user: userId });
    else throw err;
  }
  return wallet;
}

module.exports = { ensureWallet };

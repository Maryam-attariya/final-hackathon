
const router = require('express').Router();

const {
  get,
  topup,
  payForBooking,
  getPaymentReceipt,
} = require('../controllers/walletController');

const { protect } = require('../middleware/auth');

router.use(protect);

router.get('/', get);
router.post('/topup', topup);
router.post('/pay/:bookingId', payForBooking);
router.get('/receipt/:bookingId', getPaymentReceipt);

module.exports = router;

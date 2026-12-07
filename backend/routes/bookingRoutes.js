const router = require('express').Router();
const b = require('../controllers/bookingController');
const { pay } = require('../controllers/paymentController');
const { create: createReview } = require('../controllers/reviewController');
const { protect, requireRole } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);

router.post('/', requireRole('customer'), b.create);
router.get('/', b.list);
router.get('/open', requireRole('provider'), b.open);
router.get('/:id', validateObjectId('id'), b.get);
router.patch('/:id/status', validateObjectId('id'), b.updateStatus);
router.post('/:id/pay', requireRole('customer'), validateObjectId('id'), pay);
router.get('/:id/receipt', validateObjectId('id'), b.receipt);
router.post('/:id/review', requireRole('customer'), validateObjectId('id'), createReview);

module.exports = router;

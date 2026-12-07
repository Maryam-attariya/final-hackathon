const router = require('express').Router();
const a = require('../controllers/adminController');
const { protect, requireRole } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect, requireRole('admin'));
router.get('/stats', a.stats);
router.get('/bookings', a.bookings);
router.get('/export/bookings.csv', a.exportCsv);
router.get('/users', a.users);
router.patch('/users/:id/active', validateObjectId('id'), a.setActive);

module.exports = router;

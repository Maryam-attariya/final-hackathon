const router = require('express').Router();
const c = require('../controllers/providerController');
const { protect, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);

// Provider
router.post('/apply', requireRole('provider'), upload.array('documents', 5), c.apply);
router.get('/me', requireRole('provider'), c.mine);
router.get('/me/availability', requireRole('provider'), c.myAvailability);
router.put('/me/availability', requireRole('provider'), c.setAvailability);

// Admin
router.get('/admin/all', requireRole('admin'), c.adminList);
router.patch('/:id/verify', requireRole('admin'), validateObjectId('id'), c.verify);
router.patch('/:id/reject', requireRole('admin'), validateObjectId('id'), c.reject);

// Documents: owner or admin (checked in controller)
router.get('/:id/documents/:index', validateObjectId('id'), c.document);

// Customers
router.get('/', requireRole('customer', 'admin'), c.listVerified);
router.get('/:userId/slots', validateObjectId('userId'), c.slots);

module.exports = router;

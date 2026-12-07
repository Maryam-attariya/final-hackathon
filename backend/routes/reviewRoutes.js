const router = require('express').Router();
const { forProvider } = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.get('/provider/:userId', protect, validateObjectId('userId'), forProvider);

module.exports = router;

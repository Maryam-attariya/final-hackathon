const router = require('express').Router();
const { list, markRead, markAllRead } = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');

router.use(protect);
router.get('/', list);
router.patch('/read-all', markAllRead);
router.patch('/:id/read', validateObjectId('id'), markRead);

module.exports = router;

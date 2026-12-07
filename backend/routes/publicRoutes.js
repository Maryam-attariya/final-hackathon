const router = require('express').Router();
const { publicTrack } = require('../controllers/bookingController');

router.get('/track/:trackingNo', publicTrack);

module.exports = router;

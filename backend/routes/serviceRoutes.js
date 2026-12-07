const router = require('express').Router();
const { list } = require('../controllers/serviceController');

router.get('/', list);

module.exports = router;

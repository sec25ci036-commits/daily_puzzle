const router = require('express').Router();
const { getProfile } = require('../controllers/profileController');
const { requireAuth } = require('../middleware/auth');

router.get('/', requireAuth, getProfile);

module.exports = router;

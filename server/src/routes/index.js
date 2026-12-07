const router = require('express').Router();

router.get('/health', (req, res) => res.json({ ok: true }));
router.use('/auth', require('./authRoutes'));
router.use('/puzzle', require('./puzzleRoutes'));
router.use('/leaderboard', require('./leaderboardRoutes'));
router.use('/profile', require('./profileRoutes'));

module.exports = router;

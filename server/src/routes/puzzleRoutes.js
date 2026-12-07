const router = require('express').Router();
const c = require('../controllers/puzzleController');
const { requireAuth, optionalAuth } = require('../middleware/auth');

router.get('/games', optionalAuth, c.getGames);                         // dashboard: progress in all 5 games
router.get('/:game/levels', optionalAuth, c.getLevels);                 // level map for one game
router.get('/:game/levels/:level', optionalAuth, c.getOneLevel);        // one level + saved guesses
router.post('/submit', requireAuth, c.submit);                          // { game, level, answer }
router.post('/hint', requireAuth, c.useHint);                           // { game, level }

module.exports = router;

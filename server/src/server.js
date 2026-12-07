const app = require('./app');
const config = require('./config');

if (config.jwtSecret.startsWith('dev-only') || config.jwtSecret.startsWith('change-me')) {
  console.warn('WARNING: set a strong JWT_SECRET in server/.env before deploying.');
}

app.listen(config.port, () => console.log(`API running on http://localhost:${config.port}`));

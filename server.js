require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const app  = require('./src/app');
const { getPool } = require('./src/config/database');

const PORT = process.env.PORT || 3001;

async function start() {
  try {
    await getPool();
    app.listen(PORT, () => {
      console.log(`[Auth Service] running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('[Auth Service] Failed to start:', err.message);
    process.exit(1);
  }
}

start();

require('dotenv').config();
const express    = require('express');
const cors       = require('cors');
const { getPool }  = require('./config/database');
const authRoutes        = require('./routes/auth.routes');
const menuRoutes        = require('./routes/menu.routes');
const userRoutes        = require('./routes/user.routes');
const roleRoutes        = require('./routes/role.routes');
const errorMW           = require('./middleware/error.middleware');

const app = express();

const ALLOWED = [
  process.env.GATEWAY_URL  || 'http://localhost:3000',
  process.env.FRONTEND_URL || 'http://localhost:5173',
];
app.use(cors({
  origin: (origin, cb) => (!origin || ALLOWED.includes(origin)) ? cb(null, true) : cb(new Error('Not allowed by CORS')),
  credentials: true,
}));
app.use(express.json());
app.use((req, _res, next) => { req._startTime = Date.now(); next(); });

// ── Routes ────────────────────────────────────────────────────────────────────
// Gateway strips /api/auth  → proxy sends bare path  → mount at root
app.use(authRoutes);
// Gateway strips /api/menus → pathRewrite adds /menus → mount at /menus
app.use('/menus', menuRoutes);
// Gateway strips /api/users → pathRewrite adds /users → mount at /users
app.use('/users', userRoutes);
// Gateway strips /api/roles → pathRewrite adds /roles → mount at /roles
app.use('/roles', roleRoutes);
// ── Health ────────────────────────────────────────────────────────────────────
app.get('/api/health', async (_req, res) => {
  try {
    const pool = await getPool();
    await pool.request().query('SELECT 1 AS ok');
    res.json({ status: 'ok', service: 'auth' });
  } catch {
    res.status(503).json({ status: 'db_error', service: 'auth' });
  }
});

app.use(errorMW);
module.exports = app;

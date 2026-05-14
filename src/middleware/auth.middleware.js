const jwt = require('jsonwebtoken');

function authMiddleware(req, res, next) {
  // Dari gateway — sudah diverifikasi
  if (req.headers['x-gateway-verified'] === '1' && req.headers['x-user-id']) {
    req.user = {
      id:       parseInt(req.headers['x-user-id']) || 0,
      username: req.headers['x-user-username'] || '',
      role:     req.headers['x-user-role']     || '',
    };
    return next();
  }

  // Akses langsung — validasi JWT
  const authHeader = req.headers['authorization'];
  if (!authHeader?.startsWith('Bearer '))
    return res.status(401).json({ message: 'Token tidak ditemukan' });

  try {
    req.user = jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    res.status(401).json({ message: expired ? 'Token sudah kadaluarsa' : 'Token tidak valid' });
  }
}

module.exports = authMiddleware;

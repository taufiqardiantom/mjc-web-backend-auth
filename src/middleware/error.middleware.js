function errorMiddleware(err, _req, res, _next) {
  console.error('[Auth Service Error]', err.stack || err.message);
  const status = err.status || 500;
  res.status(status).json({ message: err.message || 'Internal server error' });
}
module.exports = errorMiddleware;

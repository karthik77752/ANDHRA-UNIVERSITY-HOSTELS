export function errorHandler(err, req, res, next) {
  console.error('[API Error]', err);

  if (err.code === 'P2002') {
    const target = err.meta?.target?.join(', ') || 'record';
    return res.status(409).json({
      error: `A record with this ${target} already exists.`,
    });
  }

  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'The requested record could not be found.' });
  }

  const status = err.statusCode || err.status || 500;
  const message =
    status >= 500
      ? 'Something went wrong on our end. Please try again in a moment.'
      : err.message || 'Request could not be completed.';

  res.status(status).json({ error: message });
}

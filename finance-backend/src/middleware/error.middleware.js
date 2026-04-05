export function errorHandler(err, req, res, _next) {
  const status  = err.statusCode ?? 500;
  const code    = err.code       ?? 'SERVER_ERROR';
  const message = err.message    ?? 'An unexpected error occurred';

  if (status >= 500) {
    console.error(`[${new Date().toISOString()}] SERVER ERROR:`, err.stack);
  }

  return res.status(status).json({
    success: false,
    error: {
      code,
      message,
      ...(err.details && { details: err.details }),
    },
  });
}

export function notFound(req, res) {
  return res.status(404).json({
    success: false,
    error: {
      code:    'NOT_FOUND',
      message: `Route ${req.method} ${req.path} does not exist`,
    },
  });
}

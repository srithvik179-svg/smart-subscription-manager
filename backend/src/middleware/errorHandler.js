import { AppError } from '../utils/validation.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
      details: err.details || undefined,
    });
  }

  // Handle malformed JSON payloads from express.json()
  if (err.type === 'entity.parse.failed' || err instanceof SyntaxError) {
    return res.status(400).json({
      error: 'Invalid JSON payload in request body',
    });
  }

  // PostgreSQL constraint violations
  if (err.code === '23514' || err.code === '23502' || err.code === '22P02') {
    return res.status(400).json({
      error: 'Invalid data violates database constraints',
      details: err.detail || err.message,
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    error: 'Internal server error',
  });
}

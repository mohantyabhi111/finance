import { ForbiddenError } from '../models/errors.js';

/**
 * requireRole('admin', 'analyst')
 * Returns middleware that allows only the listed roles through.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user?.role)) {
      return next(
        new ForbiddenError(
          `Role '${req.user?.role ?? 'unknown'}' is not permitted to perform this action`
        )
      );
    }
    next();
  };
}

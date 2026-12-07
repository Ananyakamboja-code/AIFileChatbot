import ApiError from '../utils/ApiError.js';

/**
 * Returns middleware that validates req.body against a zod schema.
 * On failure returns 400 with field-level details.
 */
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.'),
      message: i.message,
    }));
    return next(ApiError.badRequest('Validation failed', details));
  }
  req.body = result.data;
  next();
};

export default validateBody;

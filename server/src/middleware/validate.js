import ApiError from '../utils/ApiError.js';

// Validates req[source] against a zod schema and replaces it with the parsed
// (trimmed, coerced) value, so controllers only ever see clean data.
const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      field: i.path.join('.') || null,
      message: i.message,
    }));
    return next(ApiError.badRequest('Validation failed', details));
  }
  if (source === 'query') req.validatedQuery = result.data;
  else req[source] = result.data;
  next();
};

export default validate;

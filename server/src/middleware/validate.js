import { ApiError } from '../utils/ApiError.js';

/**
 * Validates req[source] against a Zod schema and replaces it with the parsed value.
 * Express 5 makes req.query a getter, so parsed query values are stored on req.validatedQuery.
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));
      throw ApiError.badRequest('Some fields are invalid', details);
    }
    if (source === 'query') req.validatedQuery = result.data;
    else req[source] = result.data;
    next();
  };
}

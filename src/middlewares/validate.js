import express from 'express';
import { z } from 'zod';
import { ApiError } from '../utils/api-error.js';

const emptyQuery = z.strictObject({});
const parseJson = express.json({ limit: '32kb', inflate: false, strict: false, type: () => true });

export function jsonBody(req, res, next) {
  const mediaType = req.get('content-type')?.split(';', 1)[0].trim().toLowerCase() ?? '';
  if (!/^application\/(?:json|[a-z0-9!#$&^_.+-]+\+json)$/.test(mediaType)) {
    return next(new ApiError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Send the body as application/json.'));
  }
  return parseJson(req, res, next);
}

export function validate({ params, query = emptyQuery, body } = {}) {
  return (req, res, next) => {
    const input = {};
    const details = [];

    for (const [location, schema] of Object.entries({ params, query, body })) {
      if (!schema) continue;
      const result = schema.safeParse(req[location]);
      if (result.success) {
        input[location] = result.data;
      } else {
        for (const issue of result.error.issues) {
          if (issue.code === 'unrecognized_keys') {
            for (const key of issue.keys) {
              details.push({
                location,
                path: [...issue.path, key].join('.'),
                message: 'Remove this unknown or read-only property.',
              });
            }
          } else {
            details.push({ location, path: issue.path.join('.'), message: issue.message });
          }
        }
      }
    }

    if (details.length) {
      return next(
        new ApiError(400, 'VALIDATION_ERROR', 'The submitted request is invalid.', details),
      );
    }
    res.locals.input = input;
    next();
  };
}

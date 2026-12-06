import { ApiError } from '../utils/api-error.js';

export function unknownRoute(_req, _res, next) {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', 'The requested route was not found.'));
}

const bodyErrors = {
  'entity.parse.failed': [400, 'MALFORMED_JSON', 'The request body is not valid JSON.'],
  'entity.too.large': [413, 'PAYLOAD_TOO_LARGE', 'The JSON body must be at most 32 KiB.'],
  'charset.unsupported': [415, 'UNSUPPORTED_MEDIA_TYPE', 'Use UTF-8 JSON.'],
  'encoding.unsupported': [415, 'UNSUPPORTED_MEDIA_TYPE', 'Send an uncompressed JSON body.'],
  'request.aborted': [400, 'INVALID_BODY', 'The request body was interrupted.'],
  'request.size.invalid': [400, 'INVALID_BODY', 'The request body size does not match its length.'],
};

export function handleErrors(logger) {
  return (error, _req, res, next) => {
    if (res.headersSent) return next(error);

    let failure = error;
    if (!(failure instanceof ApiError)) {
      if (Object.hasOwn(bodyErrors, error.type)) {
        failure = new ApiError(...bodyErrors[error.type]);
      } else if (error instanceof URIError) {
        failure = new ApiError(400, 'INVALID_PATH', 'The URL contains an invalid path encoding.');
      } else if (error.errcode === 5 || error.errcode === 6) {
        failure = new ApiError(
          503,
          'DATABASE_BUSY',
          'The database is busy. Try the request again.',
        );
      } else {
        logger.error(
          { requestId: res.locals.requestId, errorType: error.name },
          'Unexpected request error',
        );
        failure = new ApiError(500, 'INTERNAL_ERROR', 'An unexpected server error occurred.');
      }
    }

    res.status(failure.status).json({
      success: false,
      error: { code: failure.code, message: failure.message, details: failure.details },
      requestId: res.locals.requestId,
    });
  };
}

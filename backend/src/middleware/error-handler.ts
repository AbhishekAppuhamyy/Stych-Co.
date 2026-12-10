import type { ErrorRequestHandler } from 'express';
import type { ApiError } from '@stychco/types';
export const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }
  const status = error && typeof error === 'object' && 'status' in error ? error.status : undefined;
  const clientError =
    typeof status === 'number' && Number.isInteger(status) && status >= 400 && status < 500;
  if (!clientError) console.error('Unexpected API request error');
  res.status(clientError ? status : 500).json({
    success: false,
    error: clientError
      ? { code: 'INVALID_REQUEST', message: 'The request could not be processed.' }
      : { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred.' },
  } satisfies ApiError);
};

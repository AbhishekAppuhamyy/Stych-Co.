import type { RequestHandler } from 'express';
import type { ApiError } from '@stychco/types';
export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Endpoint not found.' },
  } satisfies ApiError);
};

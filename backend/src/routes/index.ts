import { Router } from 'express';
import type { ApiSuccess } from '@stychco/types';
export const routes = Router();
routes.get('/', (_req, res) =>
  res.json({ success: true, data: { service: 'stychco-api', version: 'v1' } }),
);
routes.get('/status', (_req, res) => {
  const body: ApiSuccess<{ service: string; status: string; part: string }> = {
    success: true,
    data: { service: 'stychco-api', status: 'running', part: '01' },
  };
  res.json(body);
});

import { Router } from 'express';
import { shareCreateSchema } from '@vitals/shared';
import { requireAuth } from '../middleware/auth.js';
import { query } from '../db/pool.js';

export const shareRouter = Router();

shareRouter.post('/', requireAuth, async (req, res) => {
  const parsed = shareCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'validation_error', details: parsed.error.flatten() });
    return;
  }

  const { measurementId, sharedWithUserId, expiresAt } = parsed.data;
  const requesterId = req.user!.id;

  const own = await query<{ user_id: string }>('SELECT user_id FROM measurements WHERE id = $1', [measurementId]);
  const m = own.rows[0];
  if (!m) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  if (m.user_id !== requesterId) {
    res.status(403).json({ error: 'forbidden' });
    return;
  }

  const result = await query<{ id: string }>(
    `INSERT INTO shares (measurement_id, shared_with_user_id, expires_at)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [measurementId, sharedWithUserId, expiresAt ?? null],
  );

  res.status(201).json({ id: result.rows[0]?.id });
});

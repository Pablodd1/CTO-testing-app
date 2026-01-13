import { Router } from 'express';
import { measurementCreateSchema } from '@vitals/shared';
import { query } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';

export const measurementsRouter = Router();

measurementsRouter.post('/', requireAuth, async (req, res) => {
  const parsed = measurementCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'validation_error', details: parsed.error.flatten() });
    return;
  }

  const userId = req.user!.id;
  const m = parsed.data;

  const result = await query<{ id: string }>(
    `INSERT INTO measurements (
      user_id, timestamp, hr, hrv_sdnn, hrv_rmssd, breathing_rate, confidence, device_info, raw_signal
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb)
    RETURNING id`,
    [
      userId,
      m.timestamp,
      m.hr,
      m.hrvSdnn ?? null,
      m.hrvRmssd ?? null,
      m.breathingRate,
      m.confidence,
      JSON.stringify(m.deviceInfo),
      JSON.stringify(m.rawSignal ?? null),
    ],
  );

  const row = result.rows[0];
  res.status(201).json({ id: row?.id });
});

measurementsRouter.get('/', requireAuth, async (req, res) => {
  const userId = req.user!.id;
  const result = await query(
    `SELECT id, user_id, timestamp, hr, hrv_sdnn, hrv_rmssd, breathing_rate, confidence, device_info, raw_signal
     FROM measurements
     WHERE user_id = $1
     ORDER BY timestamp DESC
     LIMIT 500`,
    [userId],
  );

  res.json({ items: result.rows });
});

measurementsRouter.get('/:id', requireAuth, async (req, res) => {
  const measurementId = req.params.id;
  const user = req.user!;

  const base = await query(
    `SELECT id, user_id, timestamp, hr, hrv_sdnn, hrv_rmssd, breathing_rate, confidence, device_info, raw_signal
     FROM measurements
     WHERE id = $1`,
    [measurementId],
  );

  const measurement = base.rows[0] as any;
  if (!measurement) {
    res.status(404).json({ error: 'not_found' });
    return;
  }

  if (measurement.user_id === user.id) {
    res.json(measurement);
    return;
  }

  if (user.role === 'doctor' || user.role === 'admin') {
    const share = await query(
      `SELECT 1
       FROM shares
       WHERE measurement_id = $1 AND shared_with_user_id = $2 AND (expires_at IS NULL OR expires_at > now())
       LIMIT 1`,
      [measurementId, user.id],
    );

    if (share.rowCount && share.rowCount > 0) {
      res.json(measurement);
      return;
    }
  }

  res.status(403).json({ error: 'forbidden' });
});

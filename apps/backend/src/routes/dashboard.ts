import { Router } from 'express';
import { query } from '../db/pool.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

export const dashboardRouter = Router();

dashboardRouter.get('/', requireAuth, requireRole(['doctor', 'admin']), async (req, res) => {
  const doctorId = req.user!.id;

  const result = await query(
    `SELECT DISTINCT ON (u.id)
       u.id AS patient_id,
       u.email AS patient_email,
       m.id AS latest_measurement_id,
       m.timestamp AS latest_timestamp,
       m.hr AS latest_hr,
       m.breathing_rate AS latest_breathing_rate,
       m.confidence AS latest_confidence
     FROM shares s
     JOIN measurements m ON m.id = s.measurement_id
     JOIN users u ON u.id = m.user_id
     WHERE s.shared_with_user_id = $1
       AND (s.expires_at IS NULL OR s.expires_at > now())
     ORDER BY u.id, m.timestamp DESC`,
    [doctorId],
  );

  res.json({ items: result.rows });
});

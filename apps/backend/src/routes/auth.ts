import { Router } from 'express';
import { isUserRole, loginRequestSchema, registerRequestSchema } from '@vitals/shared';
import { query } from '../db/pool.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import { signAccessToken } from '../auth/jwt.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const parsed = registerRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'validation_error', details: parsed.error.flatten() });
    return;
  }

  const { email, password, role } = parsed.data;
  const passwordHash = await hashPassword(password);

  try {
    const result = await query<{ id: string; role: string }>(
      'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id, role',
      [email.toLowerCase(), passwordHash, role],
    );

    const user = result.rows[0];
    if (!user || !isUserRole(user.role)) {
      res.status(500).json({ error: 'registration_failed' });
      return;
    }

    const accessToken = await signAccessToken({ sub: user.id, role: user.role });

    res.status(201).json({ userId: user.id, role: user.role, accessToken });
  } catch (err: any) {
    if (String(err?.code) === '23505') {
      res.status(409).json({ error: 'email_already_registered' });
      return;
    }
    res.status(500).json({ error: 'registration_failed' });
  }
});

authRouter.post('/login', async (req, res) => {
  const parsed = loginRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'validation_error', details: parsed.error.flatten() });
    return;
  }

  const { email, password } = parsed.data;

  const result = await query<{ id: string; password_hash: string; role: string }>(
    'SELECT id, password_hash, role FROM users WHERE email = $1',
    [email.toLowerCase()],
  );

  const user = result.rows[0];
  if (!user || !isUserRole(user.role)) {
    res.status(401).json({ error: 'invalid_credentials' });
    return;
  }

  const ok = await verifyPassword(user.password_hash, password);
  if (!ok) {
    res.status(401).json({ error: 'invalid_credentials' });
    return;
  }

  const accessToken = await signAccessToken({ sub: user.id, role: user.role });
  res.status(200).json({ userId: user.id, role: user.role, accessToken });
});

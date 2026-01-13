import type { NextFunction, Request, Response } from 'express';
import type { UserRole } from '@vitals/shared';
import { verifyAccessToken } from '../auth/jwt.js';

export type AuthUser = {
  id: string;
  role: UserRole;
};

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'missing_auth' });
    return;
  }

  const token = header.slice('Bearer '.length);

  try {
    const claims = await verifyAccessToken(token);
    req.user = { id: claims.sub, role: claims.role };
    next();
  } catch {
    res.status(401).json({ error: 'invalid_token' });
  }
}

export function requireRole(roles: readonly UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const role = req.user?.role;
    if (!role) {
      res.status(401).json({ error: 'missing_auth' });
      return;
    }

    if (!roles.includes(role)) {
      res.status(403).json({ error: 'forbidden' });
      return;
    }

    next();
  };
}

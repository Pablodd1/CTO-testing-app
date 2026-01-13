import { SignJWT, jwtVerify } from 'jose';
import { TextEncoder } from 'node:util';
import { getEnv } from '../config/env.js';
import type { UserRole } from '@vitals/shared';

const env = getEnv();
const secretKey = new TextEncoder().encode(env.JWT_SECRET);

export type AccessTokenClaims = {
  sub: string;
  role: UserRole;
};

export async function signAccessToken(claims: AccessTokenClaims): Promise<string> {
  return new SignJWT({ role: claims.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secretKey);
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims> {
  const { payload } = await jwtVerify(token, secretKey);

  const sub = payload.sub;
  const role = payload.role;

  if (typeof sub !== 'string') throw new Error('Invalid token subject');
  if (role !== 'patient' && role !== 'doctor' && role !== 'admin') throw new Error('Invalid token role');

  return { sub, role };
}

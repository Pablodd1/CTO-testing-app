import { z } from 'zod';

export type UserRole = 'patient' | 'doctor' | 'admin';

export const userRoleSchema = z.enum(['patient', 'doctor', 'admin']);

export function isUserRole(value: unknown): value is UserRole {
  return value === 'patient' || value === 'doctor' || value === 'admin';
}

export const registerRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
  role: userRoleSchema.optional().default('patient'),
});
export type RegisterRequest = z.infer<typeof registerRequestSchema>;

export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
});
export type LoginRequest = z.infer<typeof loginRequestSchema>;

export const deviceInfoSchema = z
  .object({
    platform: z.enum(['desktop', 'ios', 'android']),
    model: z.string().min(1).max(200),
    camera: z.string().min(1).max(200).optional(),
    resolution: z.string().min(1).max(50).optional(),
    fps: z.number().int().positive().optional(),
    appVersion: z.string().min(1).max(50).optional(),
  })
  .strict();
export type DeviceInfo = z.infer<typeof deviceInfoSchema>;

export const measurementCreateSchema = z
  .object({
    timestamp: z.string().datetime(),
    hr: z.number().min(30).max(220),
    hrvSdnn: z.number().min(0).max(500).optional(),
    hrvRmssd: z.number().min(0).max(500).optional(),
    breathingRate: z.number().min(4).max(60),
    confidence: z.number().min(0).max(100),
    deviceInfo: deviceInfoSchema,
    rawSignal: z.unknown().optional(),
  })
  .strict();
export type MeasurementCreate = z.infer<typeof measurementCreateSchema>;

export const measurementSchema = measurementCreateSchema.extend({
  id: z.string().uuid(),
  userId: z.string().uuid(),
});
export type Measurement = z.infer<typeof measurementSchema>;

export const shareCreateSchema = z
  .object({
    measurementId: z.string().uuid(),
    sharedWithUserId: z.string().uuid(),
    expiresAt: z.string().datetime().optional(),
  })
  .strict();
export type ShareCreate = z.infer<typeof shareCreateSchema>;

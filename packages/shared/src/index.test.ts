import { describe, expect, it } from 'vitest';
import { measurementCreateSchema } from './index.js';

describe('shared schemas', () => {
  it('validates a minimal measurement payload', () => {
    const parsed = measurementCreateSchema.parse({
      timestamp: new Date().toISOString(),
      hr: 70,
      breathingRate: 14,
      confidence: 90,
      deviceInfo: {
        platform: 'desktop',
        model: 'test',
      },
    });

    expect(parsed.hr).toBe(70);
  });
});

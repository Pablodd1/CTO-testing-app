import { describe, expect, it } from 'vitest';
import { calculateHrv } from './hrvMetrics.js';

describe('calculateHrv', () => {
  it('computes basic metrics for plausible RR intervals', () => {
    const rr = [800, 810, 790, 805, 815, 800];
    const m = calculateHrv(rr);
    expect(m).not.toBeNull();
    if (!m) return;

    expect(m.meanRrMs).toBeGreaterThan(700);
    expect(m.meanRrMs).toBeLessThan(900);
    expect(m.sdnnMs).toBeGreaterThan(0);
    expect(m.rmssdMs).toBeGreaterThan(0);
    expect(m.pnn50).toBeGreaterThanOrEqual(0);
    expect(m.pnn50).toBeLessThanOrEqual(1);
  });
});

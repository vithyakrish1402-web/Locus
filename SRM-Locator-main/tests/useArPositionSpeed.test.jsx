// @vitest-environment jsdom
//
// useArPosition hands the filter each fix's own speed (utils/arPosition.js: a phone that says
// it is standing still keeps the steadier smoothing even on good fixes).
import { describe, it, expect, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useArPosition } from '../src/hooks/useArPosition.js';

afterEach(() => {
  cleanup();
  delete navigator.geolocation;
});

const LAT = 12.8230;
const M = 1 / 111320;

// Walks north at 1.4 m/s with good (5 m) fixes, each reporting `speed`; returns how far
// behind the hook's position ends up, in metres.
const lagWith = (speed) => {
  let onFix;
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: { watchPosition: (ok) => { onFix = ok; return 1; }, clearWatch: () => {} },
  });
  const { result } = renderHook(() => useArPosition(null));
  for (let s = 0; s <= 30; s++) {
    act(() => onFix({ coords: { latitude: LAT + 1.4 * s * M, longitude: 80.044, accuracy: 5, speed }, timestamp: s * 1000 }));
  }
  return (LAT + 1.4 * 30 * M - result.current.position.lat) / M;
};

describe('useArPosition', () => {
  it('passes the fix\'s speed on: a phone saying it is still is followed the steady way', () => {
    expect(lagWith(0)).toBeGreaterThan(3);
  });

  it('and one walking, the faster way', () => {
    expect(lagWith(1.4)).toBeLessThan(1.5);
  });
});

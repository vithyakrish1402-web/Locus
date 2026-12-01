// @vitest-environment jsdom
//
// Stage 3 placement through the real ARCompass: the destination's tag goes on its
// building's nearest wall (found by place id, whatever the name says), a road's end keeps
// a place's tag on the ground, and a place AR Scan knows nothing about no longer sinks to
// the ground.
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act, cleanup, fireEvent } from '@testing-library/react';

vi.mock('framer-motion', () => ({
  motion: { div: ({ children, className }) => <div className={className}>{children}</div> },
}));

const { default: ARCompass } = await import('../src/ARCompass.jsx');

afterEach(cleanup);

const HERE = { lat: 12.8230, lng: 80.0440 };
const rad = (d) => (d * Math.PI) / 180;
const off = (east, north) => ({
  lat: HERE.lat + north / 111320,
  lng: HERE.lng + east / (111320 * Math.cos(rad(HERE.lat))),
});
const rect = (east, north, w, h) => {
  const c = [off(east - w / 2, north - h / 2), off(east + w / 2, north - h / 2), off(east + w / 2, north + h / 2), off(east - w / 2, north + h / 2)];
  return [...c, c[0]].map((p) => [p.lat, p.lng]);
};

const faceNorth = () => {
  const event = new Event('deviceorientationabsolute');
  Object.assign(event, { absolute: true, alpha: 0, beta: 90, gamma: 0 });
  window.dispatchEvent(event);
};
const openAr = async (props) => {
  render(<ARCompass liveLocation={HERE} onClose={() => {}} {...props} />);
  await act(async () => fireEvent.click(screen.getByRole('button', { name: /^Start AR Scan$/ })));
  act(() => faceNorth());
  // Let the tag land (the engine's easing).
  await act(() => new Promise((r) => setTimeout(r, 600)));
};
const targetTag = () => screen.getAllByTestId('ar-tag').find((t) => t.dataset.variant === 'target');
const leftOf = (el) => parseFloat(el.style.left);
const topOf = (el) => parseFloat(el.style.top);

// A deep block straight north: centre 120 m away, its south wall (the one you see) 80 m.
const centre = off(0, 120);
const DEEP = { id: 77, name: 'DEEP BLOCK', ...centre, footprint: rect(0, 120, 60, 80) };

describe('the destination tag, Stage 3', () => {
  it('sits on the wall facing you: same direction as the centre, higher (the wall is nearer)', async () => {
    await openAr({ target: { ...centre, name: DEEP.name, placeId: 77 }, buildings: [DEEP] });
    const onWall = targetTag();
    const [wallLeft, wallTop] = [leftOf(onWall), topOf(onWall)];
    cleanup();
    await openAr({ target: { ...centre, name: DEEP.name, placeId: 77 }, buildings: [{ ...DEEP, footprint: undefined }] });
    expect(wallLeft).toBeCloseTo(leftOf(targetTag()), 0);
    expect(wallTop).toBeLessThan(topOf(targetTag()) - 1);
  });

  it('finds its building by place id even when the name differs, so it is anchored as that building', async () => {
    await openAr({ target: { ...centre, name: 'Deep Block (main)', placeId: 77 }, buildings: [DEEP] });
    const byId = topOf(targetTag());
    cleanup();
    await openAr({ target: { ...centre, name: 'Deep Block (main)' }, buildings: [DEEP] });
    const unmatched = topOf(targetTag());
    // Matched: a building, on its wall, at its height; unmatched, a small unknown place.
    expect(byId).toBeLessThan(unmatched - 1);
  });

  const SPOT = { ...off(0, 120), name: 'FOOD STALL' };
  const ROUTE = [HERE, off(0, 60), off(0, 120)];

  it('a place it knows nothing about sits above the ground now', async () => {
    await openAr({ target: SPOT });
    const unknown = topOf(targetTag());
    cleanup();
    await openAr({ target: SPOT, meetingPoint: SPOT });
    const ground = topOf(targetTag());
    expect(unknown).toBeLessThan(ground - 0.5); // higher on screen
  });

  it('the meeting point stays on the ground, where its road ends, whether the road is drawn or not', async () => {
    await openAr({ target: SPOT, meetingPoint: SPOT, routePath: ROUTE });
    const withRoad = topOf(targetTag());
    cleanup();
    await openAr({ target: SPOT, meetingPoint: SPOT });
    expect(withRoad).toBeCloseTo(topOf(targetTag()), 1);
  });
});

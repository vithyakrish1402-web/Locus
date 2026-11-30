// @vitest-environment jsdom
//
// The tag layer's one pressable tag (AR Scan focus mode): with onTargetPress, the
// destination's tag is a button and every other tag stays a plain, hidden label, however
// many there are; without it, no tag is a button.
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import ARLandmarkLayer from '../src/components/ARLandmarkLayer.jsx';
import { orientationFromAngles } from '../src/utils/landmarkAnchorEngine.js';

afterEach(cleanup);

const HERE = { lat: 12.8230, lng: 80.0440, accuracy: 5 };
const north = (m, east = 0) => ({ lat: HERE.lat + m / 111320, lng: HERE.lng + east / (111320 * Math.cos((HERE.lat * Math.PI) / 180)) });
const LANDMARKS = [
  { id: 'building-1', kind: 'building', name: 'WEST', heightM: null, ...north(120, -40) },
  { id: 'building-2', kind: 'building', name: 'EAST', heightM: null, ...north(150, 40) },
  { id: 'member-a', kind: 'member', name: 'Asha', heightM: null, ...north(60, 10) },
  { id: 'target', kind: 'target', building: true, name: 'MIDDLE', heightM: 15, ...north(90) },
];
const view = { q: orientationFromAngles({ headingDeg: 0, pitchDeg: 0 }), hFovDeg: 60, width: 400, height: 800, topMarginPx: 8, targetId: 'target' };
const renderLayer = (props) => render(<ARLandmarkLayer landmarks={LANDMARKS} position={HERE} view={view} {...props} />);

describe('the tag layer in focus mode', () => {
  it('only the destination tag is a button, among several tags', () => {
    const onTargetPress = vi.fn();
    renderLayer({ onTargetPress, targetPressLabel: 'Showing only MIDDLE. Show all places' });
    expect(screen.getAllByTestId('ar-tag').length).toBe(4);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].dataset.variant).toBe('target');
    for (const t of screen.getAllByTestId('ar-tag').filter((el) => el.dataset.variant !== 'target')) {
      expect(t.tagName).toBe('DIV');
      expect(t.getAttribute('aria-hidden')).toBe('true');
    }
    fireEvent.click(buttons[0]);
    expect(onTargetPress).toHaveBeenCalledTimes(1);
  });

  it('without onTargetPress, no tag is a button', () => {
    renderLayer({});
    expect(screen.getAllByTestId('ar-tag').length).toBe(4);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
});

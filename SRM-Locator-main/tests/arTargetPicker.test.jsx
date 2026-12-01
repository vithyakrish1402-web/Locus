// @vitest-environment jsdom
//
// AR Scan's Finding picker on its own: choosing a building hands AR Scan the building's
// own id with its spot and name (utils/arTags.js findTargetBuilding matches on it first);
// a person or the meeting point carries none.
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, within } from '@testing-library/react';
import ArTargetPicker from '../src/components/ar/ArTargetPicker.jsx';

afterEach(cleanup);

const ME = { lat: 12.8230, lng: 80.0440 };
const MBA = { id: 33, name: 'MBA BLOCK', lat: 12.8236698, lng: 80.0440245 };
const RALLY = { lat: 12.8240, lng: 80.0441, name: 'RALLY POINT' };

const open = (onChoose) => render(
  <ArTargetPicker open onClose={() => {}} me={ME} target={null} members={[]} buildings={[MBA]} meetingPoint={RALLY} selfUid={null} onChoose={onChoose} />,
);
const row = (text) => within(screen.getByTestId('ar-target-picker')).getAllByTestId('ar-picker-row').find((r) => r.textContent.includes(text));

describe('the Finding picker', () => {
  it('a building comes with its own id', () => {
    const onChoose = vi.fn();
    open(onChoose);
    fireEvent.click(row('MBA BLOCK'));
    expect(onChoose).toHaveBeenCalledWith({ lat: MBA.lat, lng: MBA.lng, name: MBA.name, placeId: 33 });
  });

  it('the meeting point carries no place id (it is not a building)', () => {
    const onChoose = vi.fn();
    open(onChoose);
    fireEvent.click(row('Meeting point'));
    expect(onChoose.mock.calls[0][0].placeId).toBeUndefined();
  });
});

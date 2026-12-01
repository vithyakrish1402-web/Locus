// AR Scan focus mode's pure rules: which target is a building (findTargetBuilding), when
// AR Scan is focused (isArFocused), and the third road source in arRoutePathFor.
import { describe, it, expect } from 'vitest';
import { findTargetBuilding, isArFocused, TARGET_BUILDING_MATCH_M } from '../src/utils/arTags';
import { arRoutePathFor, arSelectedPlaceFor } from '../src/utils/arRoadLine';

const north = (from, m) => ({ lat: from.lat + m / 111320, lng: from.lng });
const MBA = { id: 33, name: 'MBA BLOCK', lat: 12.8236698, lng: 80.0440245 };
const RAMAN = { id: 32, name: 'C V RAMAN BLOCK', lat: 12.8250609, lng: 80.0443539 };
const BUILDINGS = [MBA, RAMAN];

describe('findTargetBuilding', () => {
  it('finds the building a target was made from', () => {
    expect(findTargetBuilding({ lat: MBA.lat, lng: MBA.lng, name: MBA.name }, BUILDINGS)).toBe(MBA);
  });

  it('allows a little drift, up to TARGET_BUILDING_MATCH_M', () => {
    expect(findTargetBuilding({ ...north(MBA, TARGET_BUILDING_MATCH_M - 5), name: MBA.name }, BUILDINGS)).toBe(MBA);
    expect(findTargetBuilding({ ...north(MBA, TARGET_BUILDING_MATCH_M + 5), name: MBA.name }, BUILDINGS)).toBeNull();
  });

  it('needs the name too: a meeting point on a building is not that building', () => {
    expect(findTargetBuilding({ lat: MBA.lat, lng: MBA.lng, name: 'RALLY POINT' }, BUILDINGS)).toBeNull();
  });

  it('never matches a group member, even one standing in a building', () => {
    expect(findTargetBuilding({ lat: MBA.lat, lng: MBA.lng, name: MBA.name, memberUid: 'u-b' }, BUILDINGS)).toBeNull();
    expect(findTargetBuilding({ lat: MBA.lat, lng: MBA.lng, name: MBA.name, memberId: 's-b' }, BUILDINGS)).toBeNull();
  });

  it('copes with nothing to match', () => {
    expect(findTargetBuilding(null, BUILDINGS)).toBeNull();
    expect(findTargetBuilding({ lat: MBA.lat, lng: MBA.lng, name: MBA.name }, null)).toBeNull();
    expect(findTargetBuilding({ name: MBA.name }, BUILDINGS)).toBeNull();
  });
});

describe('isArFocused', () => {
  const target = { lat: MBA.lat, lng: MBA.lng, name: MBA.name };

  it('is focused on a building', () => {
    expect(isArFocused(target, BUILDINGS)).toBe(true);
  });

  it('is not once its tag was tapped for this very target', () => {
    expect(isArFocused(target, BUILDINGS, target)).toBe(false);
  });

  it('is again when the building is chosen again (a new target object)', () => {
    expect(isArFocused({ ...target }, BUILDINGS, target)).toBe(true);
  });

  it('is not on a person, the meeting point, the campus default or nothing', () => {
    expect(isArFocused({ ...target, memberUid: 'u-b' }, BUILDINGS)).toBe(false);
    expect(isArFocused({ lat: 12.82, lng: 80.04, name: 'RALLY POINT' }, BUILDINGS)).toBe(false);
    expect(isArFocused({ lat: 12.823, lng: 80.044, name: 'SRM_HQ' }, BUILDINGS)).toBe(false);
    expect(isArFocused(null, BUILDINGS)).toBe(false);
  });
});

describe('arRoutePathFor: the focused building as a third road source', () => {
  const pt = (m) => north(MBA, -m);
  const target = { lat: MBA.lat, lng: MBA.lng, name: MBA.name };
  const placeRoute = { path: [pt(80), pt(0)], isRealRoute: true };
  const rally = { lat: 1, lng: 2, name: 'RALLY' };
  const rallyRoute = { path: [pt(5), pt(1)], isRealRoute: true };

  it('draws the building route when AR Scan is aimed at the building', () => {
    expect(arRoutePathFor(target, { selectedPlace: target, selectedRoute: placeRoute })).toBe(placeRoute.path);
  });

  it('only for the building AR Scan is aimed at', () => {
    expect(arRoutePathFor({ ...RAMAN }, { selectedPlace: target, selectedRoute: placeRoute })).toBeNull();
  });

  it('refuses the same routes the other two refuse', () => {
    expect(arRoutePathFor(target, { selectedPlace: target, selectedRoute: null })).toBeNull();
    expect(arRoutePathFor(target, { selectedPlace: target, selectedRoute: { ...placeRoute, isRealRoute: false } })).toBeNull();
    expect(arRoutePathFor(target, { selectedPlace: target, selectedRoute: { ...placeRoute, fromCampusGraph: true } })).toBeNull();
    expect(arRoutePathFor(target, { selectedPlace: target, selectedRoute: { path: [pt(1)], isRealRoute: true } })).toBeNull();
  });

  it('never for a member', () => {
    expect(arRoutePathFor({ ...target, memberUid: 'u-b' }, { selectedPlace: target, selectedRoute: placeRoute })).toBeNull();
  });

  it('the meeting point keeps its own route, and a destination that matches wins', () => {
    expect(arRoutePathFor(rally, { activeWaypoint: rally, walkingRoute: rallyRoute, selectedPlace: target, selectedRoute: placeRoute }))
      .toBe(rallyRoute.path);
    // Aimed at the meeting point with no route yet: no road, never the building's.
    expect(arRoutePathFor(rally, { activeWaypoint: rally, walkingRoute: null, selectedPlace: rally, selectedRoute: placeRoute }))
      .toBeNull();
  });

  it('with your own destination elsewhere, the building still gets its road', () => {
    const mine = { lat: 5, lng: 6, name: 'TECH PARK' };
    expect(arRoutePathFor(target, { personalTarget: mine, personalRoute: rallyRoute, selectedPlace: target, selectedRoute: placeRoute }))
      .toBe(placeRoute.path);
  });
});

describe('arSelectedPlaceFor: which building gets a route lookup of its own', () => {
  const target = { lat: MBA.lat, lng: MBA.lng, name: MBA.name };

  it('the focused building', () => {
    expect(arSelectedPlaceFor(target, { focused: true })).toBe(target);
  });

  it('nothing out of focus mode, or with no target', () => {
    expect(arSelectedPlaceFor(target, { focused: false })).toBeNull();
    expect(arSelectedPlaceFor(null, { focused: true })).toBeNull();
  });

  it('never the meeting point, even on a building, so AR Scan on it while you navigate elsewhere still draws no road', () => {
    expect(arSelectedPlaceFor(target, { focused: true, activeWaypoint: { lat: MBA.lat, lng: MBA.lng, name: 'RALLY POINT' } })).toBeNull();
  });

  it('never your own destination: its own route serves', () => {
    expect(arSelectedPlaceFor(target, { focused: true, personalTarget: { ...target } })).toBeNull();
  });

  it('a building elsewhere while you have both', () => {
    expect(arSelectedPlaceFor(target, { focused: true, personalTarget: RAMAN, activeWaypoint: { lat: 1, lng: 2 } })).toBe(target);
  });
});

// AR Scan placement, Stage 3: tags aimed at a building's nearest wall (its outline), the
// destination's tag kept on its anchor whatever else is on screen, robust matching of a
// target to its building, a sensible height for a place AR Scan doesn't know, and a GPS
// filter that follows good fixes faster without changing how it treats poor ones.
import { describe, it, expect } from 'vitest';
import {
  LandmarkAnchorEngine,
  orientationFromAngles,
  layoutTags,
  nearestOutlinePoint,
  usableOutline,
  anchorPointFor,
  outlineCrossingToward,
  targetHeightM,
  OUTLINE_MAX_PIN_GAP_M,
  DEFAULT_BUILDING_HEIGHT_M,
  PERSON_HEIGHT_M,
  UNKNOWN_PLACE_HEIGHT_M,
  TAG_TICK_PX,
} from '../src/utils/landmarkAnchorEngine.js';
import { buildArLandmarks } from '../src/arLandmarks.js';
import { findTargetBuilding, normalisePlaceName, TARGET_BUILDING_MATCH_M } from '../src/utils/arTags.js';
import { createPositionFilter, GPS_GOOD_ACCURACY_M, GPS_PROCESS_SPEED_MPS, GPS_MAX_ACCURACY_M } from '../src/utils/arPosition.js';
import { calculateBearing, calculateDistanceMeters } from '../src/utils/geoMath.js';
import { SRM_MASTER_DATABASE } from '../src/srmDatabase.js';

const HERE = { lat: 12.8230, lng: 80.0440 };
const rad = (d) => (d * Math.PI) / 180;
// A point `east`, `north` metres from `from`.
const off = (east, north, from = HERE) => ({
  lat: from.lat + north / 111320,
  lng: from.lng + east / (111320 * Math.cos(rad(from.lat))),
});
// A rectangle `w` x `h` metres centred `east`, `north` of HERE, as [[lat, lng], ...], closed.
const rect = (east, north, w, h) => {
  const c = [off(east - w / 2, north - h / 2), off(east + w / 2, north - h / 2), off(east + w / 2, north + h / 2), off(east - w / 2, north + h / 2)];
  return [...c, c[0]].map((p) => [p.lat, p.lng]);
};
const metresBetween = (a, b) => calculateDistanceMeters(a.lat, a.lng, b.lat, b.lng);

describe('nearestOutlinePoint', () => {
  // A 60 x 40 m block whose centre is 100 m north.
  const outline = rect(0, 100, 60, 40);

  it('from the south, the middle of the south wall: 80 m away, not the centre 100 m away', () => {
    const near = nearestOutlinePoint(HERE, outline);
    expect(near.inside).toBe(false);
    expect(near.distanceM).toBeCloseTo(80, 0);
    expect(metresBetween(near, off(0, 80))).toBeLessThan(0.5);
  });

  it('from the south-east, the nearest corner', () => {
    const from = off(100, 40);
    const near = nearestOutlinePoint(from, outline);
    expect(metresBetween(near, off(30, 80))).toBeLessThan(0.5);
  });

  it('knows when you are inside', () => {
    expect(nearestOutlinePoint(off(0, 100), outline).inside).toBe(true);
  });

  it('works on an open ring as on a closed one', () => {
    expect(nearestOutlinePoint(HERE, outline.slice(0, 4)).distanceM).toBeCloseTo(80, 0);
  });

  it('nothing for fewer than three usable points', () => {
    expect(nearestOutlinePoint(HERE, outline.slice(0, 2))).toBeNull();
    expect(nearestOutlinePoint(HERE, [[NaN, 1], [1, NaN], ['x', 2]])).toBeNull();
    expect(nearestOutlinePoint(HERE, null)).toBeNull();
  });
});

describe('usableOutline', () => {
  const outline = rect(0, 100, 60, 40);

  it('trusts an outline around its pin', () => {
    expect(usableOutline(off(0, 100), outline)).toBe(outline);
  });

  it('trusts one with the pin just outside a wall', () => {
    expect(usableOutline(off(0, 80 - (OUTLINE_MAX_PIN_GAP_M - 1)), outline)).toBe(outline);
  });

  it('ignores an outline far from its pin (wrong data): the pin is used', () => {
    expect(usableOutline(off(0, 80 - (OUTLINE_MAX_PIN_GAP_M + 5)), outline)).toBeNull();
    expect(usableOutline(off(400, 400), outline)).toBeNull();
  });

  it('ignores a broken outline', () => {
    expect(usableOutline(off(0, 100), [[1, 2]])).toBeNull();
    expect(usableOutline(off(0, 100), null)).toBeNull();
  });

  it('every campus outline today is usable (each pin sits inside its own)', () => {
    const outlined = SRM_MASTER_DATABASE.filter((b) => Array.isArray(b.footprint));
    expect(outlined.length).toBeGreaterThanOrEqual(30);
    for (const b of outlined) expect(usableOutline(b, b.footprint)).toBe(b.footprint);
  });
});

describe('outlineCrossingToward', () => {
  const outline = rect(0, 100, 60, 40); // walls at y 80 and 120, x -30 and 30

  it('where the line to the centre first meets the outline', () => {
    const hit = outlineCrossingToward(HERE, off(0, 100), outline);
    expect(hit.distanceM).toBeCloseTo(80, 0);
    expect(metresBetween(hit, off(0, 80))).toBeLessThan(0.5);
  });

  it('the near side, never the far one, at an angle too', () => {
    const from = off(-90, 70);
    const hit = outlineCrossingToward(from, off(0, 100), outline); // crosses the west wall first
    expect(metresBetween(hit, off(-30, 90))).toBeLessThan(0.5);
  });

  it('on a U-shaped building, the first wall the line meets, not a later one', () => {
    // A U open to the south: arms x -30..-10 and 10..30, joined at the top (y 120..140).
    const u = [off(-30, 80), off(-10, 80), off(-10, 120), off(10, 120), off(10, 80), off(30, 80), off(30, 140), off(-30, 140)]
      .map((p) => [p.lat, p.lng]);
    // Seen from the east, with its pin in the west arm: the line crosses the east arm (in at
    // x 30, out at x 10) and the west arm's inner wall (x -10) on the way.
    const hit = outlineCrossingToward(off(60, 100), off(-20, 100), u);
    expect(metresBetween(hit, off(30, 100))).toBeLessThan(0.5);
  });

  it('nothing when the line never reaches the outline', () => {
    expect(outlineCrossingToward(HERE, off(0, 50), outline)).toBeNull();
    expect(outlineCrossingToward(HERE, off(0, 100), outline.slice(0, 2))).toBeNull();
  });
});

describe('anchorPointFor', () => {
  const pin = off(0, 100);
  const landmark = { lat: pin.lat, lng: pin.lng, outline: rect(0, 100, 60, 40) };

  it('the wall facing you, on the line to the centre', () => {
    const a = anchorPointFor(HERE, landmark);
    expect(a.onOutline).toBe(true);
    expect(metresBetween(a, off(0, 80))).toBeLessThan(0.5);
  });

  it('from off to one side, still on the line to the centre, not the nearest corner', () => {
    const from = off(100, 40); // the line to the centre meets the east wall 2 m from its corner
    const a = anchorPointFor(from, landmark);
    const nearest = nearestOutlinePoint(from, landmark.outline);
    expect(Math.abs(calculateBearing(from.lat, from.lng, a.lat, a.lng) - calculateBearing(from.lat, from.lng, pin.lat, pin.lng))).toBeLessThan(0.5);
    expect(metresBetween(from, a)).toBeLessThan(metresBetween(from, pin));
    expect(metresBetween(a, nearest)).toBeGreaterThan(1);
  });

  it('close to a big campus building, the tag stays in the building\'s direction (UNIVERSITY BUILDING from the south-east)', () => {
    const uni = buildArLandmarks([SRM_MASTER_DATABASE.find((b) => b.name === 'UNIVERSITY BUILDING')], {})[0];
    const from = off(70, -45, uni);
    const a = anchorPointFor(from, uni);
    expect(a.onOutline).toBe(true);
    expect(Math.abs(calculateBearing(from.lat, from.lng, a.lat, a.lng) - calculateBearing(from.lat, from.lng, uni.lat, uni.lng))).toBeLessThan(0.5);
    expect(metresBetween(from, a)).toBeLessThan(metresBetween(from, uni) - 15);
  });

  it('the pin, from inside the building', () => {
    const a = anchorPointFor(off(5, 95), landmark);
    expect(a.onOutline).toBe(false);
    expect(a.lat).toBe(pin.lat);
  });

  it('the pin, with no outline', () => {
    expect(anchorPointFor(HERE, { lat: pin.lat, lng: pin.lng, outline: null })).toEqual({ lat: pin.lat, lng: pin.lng, onOutline: false });
  });

  it('the pin, when it sits just outside its outline and the line never crosses it', () => {
    const outside = off(0, 75); // 5 m short of the south wall
    expect(anchorPointFor(HERE, { lat: outside.lat, lng: outside.lng, outline: landmark.outline })).toEqual({ lat: outside.lat, lng: outside.lng, onOutline: false });
  });
});

describe('buildArLandmarks', () => {
  it('passes a usable outline and the building\'s own id', () => {
    const mba = SRM_MASTER_DATABASE.find((b) => b.name === 'MBA BLOCK');
    const [l] = buildArLandmarks([mba], {});
    expect(l.outline).toBe(mba.footprint);
    expect(l.placeId).toBe(mba.id);
  });

  it('a pin-only building has no outline', () => {
    const pinOnly = SRM_MASTER_DATABASE.find((b) => !b.footprint);
    expect(buildArLandmarks([pinOnly], {})[0].outline).toBeNull();
  });

  it('an entrance wins over the outline', () => {
    const mba = SRM_MASTER_DATABASE.find((b) => b.name === 'MBA BLOCK');
    const entrance = { lat: mba.lat - 0.0001, lng: mba.lng };
    const [l] = buildArLandmarks([mba], { [mba.id]: { name: mba.name, entrance } });
    expect(l.outline).toBeNull();
    expect(l.lat).toBe(entrance.lat);
  });
});

describe('the engine aims at the wall facing you', () => {
  const W = 412;
  const H = 891;
  // A block straight north: centre 100 m away, south wall 80 m away.
  const centre = off(0, 100);
  const outline = rect(0, 100, 60, 40);
  const frameFor = (l) => {
    const e = new LandmarkAnchorEngine();
    e.setLandmarks([l]);
    e.setPosition(HERE);
    return e.frame({ q: orientationFromAngles({ headingDeg: 0, pitchDeg: 0 }), hFovDeg: 60, width: W, height: H, nowMs: 0 }).tags[0];
  };
  const withOutline = () => frameFor({ id: 'b', kind: 'building', name: 'N', heightM: 30, ...centre, outline });
  const pinOnly = () => frameFor({ id: 'b', kind: 'building', name: 'N', heightM: 30, ...centre, outline: null });

  it('in the building\'s direction, as before', () => {
    expect(withOutline().onOutline).toBe(true);
    expect(withOutline().camAzDeg).toBeCloseTo(pinOnly().camAzDeg, 1);
  });

  it('higher: the wall is nearer than the centre, so the same height looks taller', () => {
    // 60% of 30 m up, less the phone's 1.4 m: atan(16.6 / 80) against atan(16.6 / 100).
    expect(withOutline().camElDeg).toBeCloseTo((Math.atan(16.6 / 80) * 180) / Math.PI, 0);
    expect(pinOnly().camElDeg).toBeCloseTo((Math.atan(16.6 / 100) * 180) / Math.PI, 0);
  });

  it('the distance shown stays the centre\'s, as the readout\'s is', () => {
    expect(withOutline().distanceM).toBeCloseTo(100, 0);
  });
});

describe('the destination tag keeps its place among other tags (layoutTags)', () => {
  const W = 412;
  const H = 891;
  const tag = (id, x, y, distanceM, extra = {}) => ({ id, name: id, isTarget: false, distanceM, distanceText: `${distanceM} m`, offscreenSide: null, x, y, scale: 1, ...extra });

  it('nearer labels crowded on its spot move, it does not', () => {
    const target = tag('TARGET', 200, 400, 300, { isTarget: true });
    const crowd = [tag('A', 200, 400, 50), tag('B', 205, 402, 80), tag('C', 195, 398, 120), tag('D', 210, 405, 150)];
    const placed = layoutTags([...crowd, target], { width: W, height: H });
    const t = placed.find((p) => p.id === 'TARGET');
    expect(t.row).toBe(0);
    expect(t.x).toBe(200);
    expect(t.y).toBe(400);
    expect(t.tickPx).toBe(TAG_TICK_PX);
    expect(t.labelName).toBe('TARGET');
    // The others gave way: none sits on its row-0 spot any more.
    for (const p of placed.filter((q) => q.id !== 'TARGET')) expect(p.row > 0 || p.x !== 200 || p.y !== 400).toBe(true);
  });

  it('whichever order the tags come in', () => {
    const target = tag('TARGET', 150, 500, 400, { isTarget: true });
    const crowd = [tag('A', 150, 500, 10), tag('B', 150, 500, 20)];
    for (const list of [[target, ...crowd], [...crowd, target], [crowd[0], target, crowd[1]]]) {
      const t = layoutTags(list, { width: W, height: H }).find((p) => p.id === 'TARGET');
      expect([t.row, t.x, t.y]).toEqual([0, 150, 500]);
    }
  });

  it('is drawn last, on top', () => {
    const placed = layoutTags([tag('TARGET', 200, 400, 300, { isTarget: true }), tag('A', 200, 400, 50)], { width: W, height: H });
    expect(placed.at(-1).id).toBe('TARGET');
  });
});

describe('matching a target to its building', () => {
  const MBA = { id: 33, name: 'MBA BLOCK', ...off(0, 75) };
  const RAMAN = { id: 32, name: 'C V RAMAN BLOCK', ...off(30, 225) };
  const RAMAN_ANNEX = { id: 99, name: 'C.V. Raman Block', ...off(30, 300) };
  const list = [MBA, RAMAN, RAMAN_ANNEX];

  it('normalises names: case, spaces and punctuation', () => {
    expect(normalisePlaceName('C.V. Raman  Block')).toBe('CVRAMANBLOCK');
    expect(normalisePlaceName(' c v raman block ')).toBe('CVRAMANBLOCK');
    expect(normalisePlaceName(null)).toBe('');
  });

  it('by place id first: any name, any distance', () => {
    expect(findTargetBuilding({ ...off(0, 0), name: 'Something else', placeId: 33 }, list)).toBe(MBA);
  });

  it('works on AR landmarks too, whose own id is placeId', () => {
    const landmarks = buildArLandmarks([SRM_MASTER_DATABASE.find((b) => b.name === 'MBA BLOCK')], {});
    const mba = landmarks[0];
    expect(findTargetBuilding({ lat: 1, lng: 1, name: 'x', placeId: mba.placeId }, landmarks)).toBe(mba);
  });

  it('an unknown place id falls back to the name', () => {
    expect(findTargetBuilding({ ...MBA, name: 'mba block', placeId: 'cp-gone' }, list)).toBe(MBA);
  });

  it('by name written differently, within the match distance', () => {
    expect(findTargetBuilding({ ...off(0, 80), name: 'Mba Block' }, list)).toBe(MBA);
    expect(findTargetBuilding({ ...off(0, 75 + TARGET_BUILDING_MATCH_M + 10), name: 'MBA BLOCK' }, list)).toBeNull();
  });

  it('the nearest of two buildings with the same name', () => {
    expect(findTargetBuilding({ ...off(30, 290), name: 'C V RAMAN BLOCK' }, list)).toBe(RAMAN_ANNEX);
    expect(findTargetBuilding({ ...off(30, 230), name: 'C V RAMAN BLOCK' }, list)).toBe(RAMAN);
  });

  it('never by being near: a meeting point beside a building is not that building', () => {
    expect(findTargetBuilding({ ...off(0, 75), name: 'RALLY POINT' }, list)).toBeNull();
    expect(findTargetBuilding({ ...off(0, 75), name: '' }, list)).toBeNull();
    expect(findTargetBuilding({ ...off(0, 75), name: '--' }, list)).toBeNull();
  });
});

describe('targetHeightM', () => {
  it('a building: its own height, or the default', () => {
    expect(targetHeightM({ building: { heightM: 52 } })).toBe(52);
    expect(targetHeightM({ building: { heightM: null } })).toBe(DEFAULT_BUILDING_HEIGHT_M);
  });

  it('a person: a person\'s height', () => {
    expect(targetHeightM({ member: true })).toBe(PERSON_HEIGHT_M);
  });

  it('the meeting point, or anything a road leads to: the ground, where the road ends', () => {
    expect(targetHeightM({ onGround: true })).toBe(0);
  });

  it('a place AR Scan knows nothing else about: not the ground any more', () => {
    expect(targetHeightM({})).toBe(UNKNOWN_PLACE_HEIGHT_M);
    expect(UNKNOWN_PLACE_HEIGHT_M).toBeGreaterThan(0);
  });
});

describe('the position filter follows good fixes faster', () => {
  // The filter as it was before Stage 3, for comparison: one process speed for every fix.
  const oldFilter = () => {
    let position = null;
    let variance = 0;
    let lastAt = 0;
    return {
      update({ lat, lng, accuracy, timestamp }) {
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || !(accuracy > 0) || accuracy > GPS_MAX_ACCURACY_M) return { accepted: false, position };
        const r = accuracy * accuracy;
        if (!position) { position = { lat, lng }; variance = r; lastAt = timestamp; return { accepted: true, position }; }
        const dt = Math.max((timestamp - lastAt) / 1000, 0);
        lastAt = timestamp;
        const predicted = variance + (GPS_PROCESS_SPEED_MPS * dt) ** 2;
        const k = predicted / (predicted + r);
        position = { lat: position.lat + k * (lat - position.lat), lng: position.lng + k * (lng - position.lng) };
        variance = (1 - k) * predicted;
        return { accepted: true, position };
      },
    };
  };
  // Walking north at 1.4 m/s, one fix a second, each exactly where the phone is.
  const walk = (filter, accuracy, seconds = 30) => {
    let out;
    for (let s = 0; s <= seconds; s++) out = filter.update({ ...off(0, 1.4 * s), accuracy, timestamp: s * 1000 });
    return metresBetween(out.position, off(0, 1.4 * seconds)); // how far behind
  };

  it('with good fixes, it lags a walker much less than before', () => {
    const lagNow = walk(createPositionFilter(), 5);
    const lagBefore = walk(oldFilter(), 5);
    expect(lagBefore).toBeGreaterThan(3);
    expect(lagNow).toBeLessThan(1.5);
  });

  it('a fix just past the good mark is handled exactly as before', () => {
    const a = createPositionFilter();
    const b = oldFilter();
    for (let s = 0; s <= 20; s++) {
      const fix = { ...off(Math.sin(s) * 3, 1.4 * s), accuracy: GPS_GOOD_ACCURACY_M + 0.5 + (s % 3) * 5, timestamp: s * 1000 };
      expect(a.update(fix)).toEqual(b.update(fix));
    }
  });

  it('poor fixes still barely move a settled estimate, and the worst are still ignored', () => {
    const f = createPositionFilter();
    for (let s = 0; s < 10; s++) f.update({ ...HERE, accuracy: 25, timestamp: s * 1000 });
    const out = f.update({ ...off(0, 20), accuracy: 25, timestamp: 10000 });
    expect(metresBetween(out.position, HERE)).toBeLessThan(5);
    expect(f.update({ ...off(0, 50), accuracy: GPS_MAX_ACCURACY_M + 1, timestamp: 11000 }).accepted).toBe(false);
  });

  it('standing still on good fixes, it settles on the true spot', () => {
    const f = createPositionFilter();
    let out;
    for (let s = 0; s < 20; s++) out = f.update({ ...off(s % 2 ? 3 : -3, 0), accuracy: 5, timestamp: s * 1000 });
    expect(metresBetween(out.position, HERE)).toBeLessThan(2);
  });
});

describe('the position filter stays steady when the phone says it is standing still', () => {
  it('good fixes with a still speed are smoothed exactly as before', () => {
    const now = createPositionFilter();
    const before = createPositionFilter({ goodAccuracy: -1 }); // nothing counts as good: the old filter
    for (let s = 0; s <= 30; s++) {
      const fix = { ...off((s % 3) - 1, (s % 2) * 3 - 1.5), accuracy: 5, speed: 0.1, timestamp: s * 1000 };
      expect(now.update(fix)).toEqual(before.update(fix));
    }
  });

  it('walking (a real speed) or no speed at all: followed faster', () => {
    const lag = (speed) => {
      const f = createPositionFilter();
      let out;
      for (let s = 0; s <= 30; s++) out = f.update({ ...off(0, 1.4 * s), accuracy: 5, speed, timestamp: s * 1000 });
      return metresBetween(out.position, off(0, 1.4 * 30));
    };
    expect(lag(1.4)).toBeLessThan(1.5);
    expect(lag(null)).toBeLessThan(1.5);
    expect(lag(0)).toBeGreaterThan(3); // said still while moving: the old, slower follow
  });
});

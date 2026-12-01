// @vitest-environment jsdom
//
// AR Scan's focus mode, through the real App.jsx: aimed at a building (from the building
// list, the place card or AR Scan's own Finding picker), AR Scan shows only that building's
// tag and draws a road line to it at once, in every quality; tapping the tag shows every
// tag again and drops that road. The Rally Point's road is untouched (arRoadLineApp.test.jsx).
//
// Same harness as arRoadLineApp.test.jsx, except fetch answers with a route to wherever
// it was asked for, so a road can be checked to lead to the right building.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup, fireEvent, within } from '@testing-library/react';

const fakeSocket = vi.hoisted(() => {
  const handlers = new Map();
  return {
    id: 'self-socket',
    connected: true,
    handlers,
    on: (event, fn) => {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event).add(fn);
    },
    off: (event, fn) => {
      if (!fn) handlers.delete(event);
      else handlers.get(event)?.delete(fn);
    },
    emit: () => {},
    receive: (event, payload) => handlers.get(event)?.forEach((fn) => fn(payload)),
  };
});

vi.mock('socket.io-client', () => ({ io: () => fakeSocket }));
vi.mock('../src/firebase.js', () => ({ auth: { currentUser: null }, googleProvider: {}, db: {} }));
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: (_auth, callback) => {
    callback({ uid: 'u-self', displayName: 'Alpha', photoURL: null });
    return () => {};
  },
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  updateProfile: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => false, getPlatform: () => 'web' },
  registerPlugin: () => ({}),
}));
vi.mock('@capacitor/app', () => ({
  App: { addListener: () => Promise.resolve({ remove: () => {} }), minimizeApp: vi.fn() },
}));
vi.mock('google-map-react', () => ({ default: () => null }));
vi.mock('../src/components/TacticalLeafletMap.jsx', () => ({
  default: ({ activeWaypoint, onArTrack }) => (activeWaypoint
    ? <button title="Find with AR Scan" onClick={() => onArTrack({ lat: activeWaypoint.lat, lng: activeWaypoint.lng, name: activeWaypoint.name })} />
    : null),
}));
vi.mock('../src/hooks/useLiveUpdate.js', () => ({
  useLiveUpdate: () => ({ status: 'idle', supported: false, visible: false, applyNow: vi.fn(), dismiss: vi.fn() }),
}));
vi.mock('../src/hooks/useAppUpdate.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useAppUpdate: () => ({
      supported: false,
      status: actual.UpdateStatus.IDLE,
      manifest: null,
      installedVersion: null,
      progress: { percent: -1, loaded: 0, total: 0 },
      error: null,
      mandatory: false,
      dismissed: false,
      check: vi.fn(),
      startDownload: vi.fn(),
      openInstallSettings: vi.fn(),
      dismiss: vi.fn(),
    }),
  };
});

// 'realistic' mode's three.js modules, stood in for so it runs without WebGL. The road's
// records every strip it is given.
const roadViews = vi.hoisted(() => []);
vi.mock('../src/utils/arRoadScene.js', () => ({
  createRoadView: () => {
    const view = { setRoad: vi.fn(), setOrientation: vi.fn(), setView: vi.fn(), render: vi.fn(), dispose: vi.fn() };
    roadViews.push(view);
    return view;
  },
}));
vi.mock('../src/utils/arArrowScene.js', () => ({
  createArrowView: () => ({ setRotation: vi.fn(), setView: vi.fn(), render: vi.fn(), dispose: vi.fn() }),
}));

const { default: App } = await import('../src/App.jsx');
const { SRM_MASTER_DATABASE } = await import('../src/srmDatabase.js');
const { SETTINGS } = await import('../src/copy/settings.js');
const { rememberLocationAllowed } = await import('../src/utils/locationPermission.js');
const { clearRouteCache } = await import('../src/utils/routingProviders.js');

beforeEach(() => {
  // A fresh start each test, with location already allowed (the app's location prompt
  // would otherwise stand in front of the map).
  localStorage.clear();
  sessionStorage.clear();
  rememberLocationAllowed();
  clearRouteCache(); // the route cache is module-wide: one test's route must not answer the next
  // The camera was allowed before, so AR Scan opens without its explainer (see cameraExplainer.test.jsx).
  try { localStorage.setItem('locus.cameraAllowed', '1'); } catch { /* no storage */ }
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: vi.fn(() => {}),
      watchPosition: vi.fn(() => 1),
      clearWatch: vi.fn(),
    },
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete navigator.geolocation;
});

const { AR_FOCUS } = await import('../src/copy/arScan.js');

const HERE = { lat: 12.8230, lng: 80.0440 };
const byName = (name) => SRM_MASTER_DATABASE.find((b) => b.name === name);
const MBA = byName('MBA BLOCK'); // about 75 m north: has an outline
const RAMAN = byName('C V RAMAN BLOCK'); // about 225 m north: a pin only
const RALLY = { lat: HERE.lat + 120 / 111320, lng: HERE.lng, name: 'RALLY_ALPHA' };

// A route to whatever destination was asked for: up the middle a little west, then to it.
// The last "lng,lat" pair before the "?" is the destination.
const destinationOf = (url) => {
  const pairs = [...String(url).split('?')[0].matchAll(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g)];
  const last = pairs.at(-1);
  return { lng: Number(last[1]), lat: Number(last[2]) };
};
let routedTo; // every destination a route was asked for
const osrmAnswer = (url) => {
  const d = destinationOf(url);
  routedTo.push(d);
  const mid = { lat: (HERE.lat + d.lat) / 2, lng: HERE.lng - 0.00003 };
  return {
    ok: true,
    json: async () => ({ code: 'Ok', routes: [{ distance: 100, geometry: { coordinates: [HERE, mid, d].map((p) => [p.lng, p.lat]) } }] }),
  };
};
beforeEach(() => {
  routedTo = [];
  globalThis.fetch = vi.fn(async (url) => osrmAnswer(url));
  vi.spyOn(window, 'alert').mockImplementation(() => {});
});

const faceNorth = () => {
  const event = new Event('deviceorientationabsolute');
  Object.assign(event, { absolute: true, alpha: 0, beta: 90, gamma: 0 });
  act(() => window.dispatchEvent(event));
};
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });

let code;
const onTheMap = async ({ rally = false } = {}) => {
  navigator.geolocation.getCurrentPosition = (ok) => ok({ coords: { latitude: HERE.lat, longitude: HERE.lng, speed: 0, accuracy: 5 } });
  render(<App />);
  code = document.querySelector('.sr-only').textContent;
  fireEvent.click(screen.getByRole('button', { name: 'Create group' }));
  act(() => fakeSocket.receive('access-granted', { role: 'OWNER', roomCode: code }));
  if (rally) await act(async () => fakeSocket.receive('new-waypoint', RALLY));
  await settle();
};
const grantAndFaceNorth = async () => {
  await act(async () => fireEvent.click(screen.getByRole('button', { name: /^Start AR Scan$/ })));
  faceNorth();
  await settle();
};
const buildingsList = () => fireEvent.click(screen.getByRole('radio', { name: 'Buildings' }));
const scanFromList = async (b) => {
  buildingsList();
  fireEvent.click(screen.getByRole('button', { name: `AR Scan to ${b.name}` }));
  await grantAndFaceNorth();
};
const tags = () => screen.queryAllByTestId('ar-tag');
const targetTag = () => tags().find((t) => t.dataset.variant === 'target');
const roadLine = () => screen.queryByTestId('ar-road-line');
const roadGl = () => screen.queryByTestId('ar-road-gl');
const near = (a, b) => Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;
const chooseQuality = (quality) => {
  fireEvent.click(screen.getAllByRole('button', { name: SETTINGS.open })[0]);
  fireEvent.click(within(screen.getByRole('radiogroup', { name: SETTINGS.arQuality })).getByRole('radio', { name: SETTINGS.arQualityOptions[quality] }));
};
const pickInAr = (rowText) => {
  fireEvent.click(screen.getByTestId('ar-target-pill'));
  const picker = within(screen.getByRole('dialog', { name: 'What do you want to find?' }));
  fireEvent.click(picker.getAllByTestId('ar-picker-row').find((r) => r.textContent.includes(rowText)));
};

describe('AR Scan focus mode', () => {
  it('from the building list: only that building is tagged, and its road is drawn at once', async () => {
    await onTheMap();
    await scanFromList(MBA);
    expect(tags()).toHaveLength(1);
    expect(targetTag()).toBeTruthy();
    expect(routedTo.some((d) => near(d, MBA))).toBe(true);
    expect(roadLine()).toBeTruthy();
    expect(screen.getByTestId('ar-readout').textContent).toMatch(/min on foot/);
  });

  it('from the place card too', async () => {
    await onTheMap();
    buildingsList();
    fireEvent.click(screen.getByRole('button', { name: `View ${MBA.name}` }));
    fireEvent.click(screen.getByTestId('place-ar-scan'));
    await grantAndFaceNorth();
    expect(tags()).toHaveLength(1);
    expect(roadLine()).toBeTruthy();
  });

  it('only the focused tag takes a touch: it is a button, and nothing else in the tag layer is', async () => {
    await onTheMap();
    await scanFromList(MBA);
    const layer = screen.getByTestId('ar-labels');
    expect(layer.className).toContain('pointer-events-none');
    const buttons = within(layer).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toBe(targetTag());
    expect(buttons[0].getAttribute('aria-label')).toBe(AR_FOCUS.showAll(MBA.name));
    expect(buttons[0].className).toContain('pointer-events-auto');
  });

  it('tapping the focused tag shows every tag again and drops its road; then no tag takes a touch', async () => {
    await onTheMap();
    await scanFromList(MBA);
    await act(async () => fireEvent.click(targetTag()));
    await settle();
    expect(tags().length).toBeGreaterThan(1);
    expect(roadLine()).toBeNull();
    expect(screen.getByTestId('ar-readout').textContent).not.toMatch(/min on foot/);
    expect(within(screen.getByTestId('ar-labels')).queryAllByRole('button')).toHaveLength(0);
    for (const t of tags()) expect(t.getAttribute('aria-hidden')).toBe('true');
    // AR Scan itself stays open, still on the building.
    expect(screen.getByTestId('ar-target-pill').textContent).toContain(MBA.name);
  });

  it('choosing the building again from the picker focuses it again', async () => {
    await onTheMap();
    await scanFromList(MBA);
    await act(async () => fireEvent.click(targetTag()));
    expect(tags().length).toBeGreaterThan(1);
    pickInAr(MBA.name);
    await settle();
    expect(tags()).toHaveLength(1);
    expect(roadLine()).toBeTruthy();
  });

  it('switching to another building moves the focus and the road cleanly', async () => {
    await onTheMap();
    await scanFromList(MBA);
    expect(roadLine()).toBeTruthy();
    const before = roadLine().querySelector('polygon').getAttribute('points');
    pickInAr(RAMAN.name);
    await settle();
    expect(screen.getByTestId('ar-target-pill').textContent).toContain(RAMAN.name);
    expect(tags()).toHaveLength(1);
    expect(targetTag().getAttribute('aria-label')).toBe(AR_FOCUS.showAll(RAMAN.name));
    expect(routedTo.some((d) => near(d, RAMAN))).toBe(true);
    expect(roadLine()).toBeTruthy();
    expect(roadLine().querySelector('polygon').getAttribute('points')).not.toBe(before);
  });

  it('switching shows no road until the new building has its own route (never the old one)', async () => {
    await onTheMap();
    await scanFromList(MBA);
    expect(roadLine()).toBeTruthy();
    globalThis.fetch = vi.fn(() => new Promise(() => {})); // the next lookup never answers
    pickInAr(RAMAN.name);
    await settle();
    expect(tags()).toHaveLength(1);
    expect(roadLine()).toBeNull();
  });

  it('choosing a person in the picker leaves focus mode', async () => {
    await onTheMap();
    act(() => fakeSocket.receive('users-update', {
      'sock-1': { uid: 'u-bravo', name: 'Bravo', roomCode: code, lat: RAMAN.lat, lng: RAMAN.lng, battery: 50, lastSeen: 1 },
    }));
    await scanFromList(MBA);
    expect(tags()).toHaveLength(1);
    pickInAr('Bravo');
    await settle();
    expect(tags().length).toBeGreaterThan(1);
    expect(roadLine()).toBeNull();
  });

  it('with no route (offline), the tag shows with distance and direction only, quietly', async () => {
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('offline')));
    await onTheMap();
    await scanFromList(MBA);
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(tags()).toHaveLength(1);
    expect(roadLine()).toBeNull();
    expect(screen.getByTestId('ar-readout-distance')).toBeTruthy();
    expect(screen.getByTestId('ar-readout').textContent).not.toMatch(/min on foot/);
    expect(window.alert).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('the Rally Point is not a building: every tag stays, and its road is the meeting point one, as before', async () => {
    await onTheMap({ rally: true });
    fireEvent.click(screen.getByTitle('Find with AR Scan'));
    await grantAndFaceNorth();
    expect(tags().length).toBeGreaterThan(1);
    expect(roadLine()).toBeTruthy();
    expect(within(screen.getByTestId('ar-labels')).queryAllByRole('button')).toHaveLength(0);
    // Only the meeting point was routed to: no extra lookup for AR Scan.
    expect(routedTo.length).toBeGreaterThan(0);
    expect(routedTo.every((d) => near(d, RALLY))).toBe(true);
  });

  it('a building that is also the meeting point uses the meeting point route, with no second lookup', async () => {
    await onTheMap();
    await act(async () => fakeSocket.receive('new-waypoint', { lat: MBA.lat, lng: MBA.lng, name: MBA.name }));
    await settle();
    const lookups = routedTo.length;
    await scanFromList(MBA);
    expect(tags()).toHaveLength(1);
    expect(roadLine()).toBeTruthy();
    expect(routedTo.length).toBe(lookups);
  });
});

describe('AR Scan focus mode road, in every quality', () => {
  beforeEach(() => { roadViews.length = 0; });

  for (const quality of ['efficient', 'standard']) {
    it(`${quality}: the ribbon`, async () => {
      await onTheMap();
      chooseQuality(quality);
      await scanFromList(MBA);
      expect(tags()).toHaveLength(1);
      expect(roadLine()).toBeTruthy();
      expect(roadGl()).toBeNull();
    });
  }

  it('realistic: the 3D road, and it goes when the tag is tapped', async () => {
    await onTheMap();
    chooseQuality('realistic');
    await scanFromList(MBA);
    await settle();
    expect(tags()).toHaveLength(1);
    expect(roadGl()).toBeTruthy();
    expect(roadViews.at(-1).setRoad.mock.calls.at(-1)[0].positions.length).toBeGreaterThan(6);
    await act(async () => fireEvent.click(targetTag()));
    await settle();
    expect(roadGl()).toBeNull();
    expect(roadLine()).toBeNull();
  });
});

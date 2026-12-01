// @vitest-environment jsdom
//
// The three ways into AR Scan from the app (the building list, the place card; the Finding
// picker is covered in arTargetPicker.test.jsx) hand AR Scan the building's own id with its
// spot and name. AR Scan itself is stood in for: only the target it is given matters here.
// Harness as arFocusApp.test.jsx.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, cleanup, fireEvent } from '@testing-library/react';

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

const seenTargets = vi.hoisted(() => []);
vi.mock('../src/ARCompass.jsx', () => ({
  default: ({ target }) => { seenTargets.push(target); return null; },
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


const HERE = { lat: 12.8230, lng: 80.0440 };
const MBA = SRM_MASTER_DATABASE.find((b) => b.name === 'MBA BLOCK');

beforeEach(() => {
  seenTargets.length = 0;
  globalThis.fetch = vi.fn(() => new Promise(() => {}));
});

const onTheMap = async () => {
  navigator.geolocation.getCurrentPosition = (ok) => ok({ coords: { latitude: HERE.lat, longitude: HERE.lng, speed: 0, accuracy: 5 } });
  render(<App />);
  const code = document.querySelector('.sr-only').textContent;
  fireEvent.click(screen.getByRole('button', { name: 'Create group' }));
  act(() => fakeSocket.receive('access-granted', { role: 'OWNER', roomCode: code }));
  await act(async () => {});
};
const buildingsList = () => fireEvent.click(screen.getByRole('radio', { name: 'Buildings' }));

describe('AR Scan targets carry their building\'s own id (so matching never rests on the name alone)', () => {
  it('from the building list', async () => {
    await onTheMap();
    buildingsList();
    fireEvent.click(screen.getByRole('button', { name: `AR Scan to ${MBA.name}` }));
    expect(seenTargets.at(-1)).toMatchObject({ name: MBA.name, lat: MBA.lat, lng: MBA.lng, placeId: MBA.id });
  });

  it('from the place card', async () => {
    await onTheMap();
    buildingsList();
    fireEvent.click(screen.getByRole('button', { name: `View ${MBA.name}` }));
    fireEvent.click(screen.getByTestId('place-ar-scan'));
    expect(seenTargets.at(-1)).toMatchObject({ name: MBA.name, placeId: MBA.id });
  });
});

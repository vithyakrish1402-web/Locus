import { io } from "socket.io-client";
import { Capacitor } from '@capacitor/core';
import React, { useState, useEffect, useRef, useMemo, useCallback, Suspense } from 'react';
// `motion` is used throughout via <motion.div>/<motion.nav> JSX member expressions.
// This project's eslint config has no eslint-plugin-react (only react-hooks/react-refresh),
// so core no-unused-vars can't see through JSXMemberExpression tag names — false positive.
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence, useMotionValue, useReducedMotion } from 'framer-motion';
import GoogleMapReact from 'google-map-react';
import {
  Users, Search, Settings, Navigation, ShieldCheck,
  Building2, MessageSquare, Send, Loader2,
  BrainCircuit, UserCheck, Ban, LogOut, LockKeyhole, Eye, EyeOff, ArrowRight, X,
  Wifi, WifiOff, Bluetooth, Radio, LocateFixed, Activity,
  AlertCircle, Check, Map, Battery, Zap, Bell, ShieldAlert, Terminal, Route, Crosshair, Trash2, Scan, RefreshCw, Layers, Undo2
} from 'lucide-react';
// ... your other imports (React, framer-motion, lucide-react, etc.)


//  ADD THIS LINE RIGHT HERE
import Guide from './components/guide/Guide';
import { guideSeen, rememberGuideSeen } from './utils/guideSeen';
import BrandMark from './components/access/BrandMark';
import BootScreen from './components/access/BootScreen';
import StatusScreen from './components/access/StatusScreen';
import { Avatar, Button, Card, IconButton, InlineMessage, SegmentedControl, TextField } from './components/ui';
import PlaceCard from './components/PlaceCard';
import MeetingPointConfirm from './components/MeetingPointConfirm';
import { SETTINGS } from './copy/settings';
import { SETTINGS_Z } from './components/settings/SettingsScreen';
import SettingsHost from './components/settings/SettingsHost';
import { setSettingsOpen, isSettingsOpen } from './utils/settingsOpen';
import { isInAppDnd } from './utils/inAppDnd';
import { hasNativeAlertSound, playAlertSound, shareInAppDnd, dndAccessGranted, openDndAccessSettings } from './utils/alertSound';

// The one-time explanation of Do Not Disturb access is shown once per phone.
const DND_EXPLAINED_KEY = 'locus.dndExplained';
const dndExplainedBefore = () => {
  try { return window.localStorage?.getItem(DND_EXPLAINED_KEY) === '1'; } catch { return true; }
};
const rememberDndExplained = () => {
  try { window.localStorage?.setItem(DND_EXPLAINED_KEY, '1'); } catch { /* shown again next time */ }
};
import { SharingChip, TopBar } from './components/map/TopBar';
import { MapControls, MeetingPointButton } from './components/map/MapControls';
import MapErrorBoundary from './components/map/MapErrorBoundary';
import { BELOW_TOP_BAR } from './utils/mapChrome';
import { trimRouteBehind } from './utils/routeTrim';
import RouteCard from './components/map/RouteCard';
import {
  TurnInstructionCard,
  ArrivalPanel,
} from './components/navigation/NavigationHUD';
import { useNavigationController } from './hooks/useNavigationController';
import BuildingDirectory from './components/map/BuildingDirectory';
import { useStableAction } from './hooks/useStableAction';
import GroupHeader from './components/group/GroupHeader';
import SharingControl from './components/group/SharingControl';
import MemberOptions from './components/group/MemberOptions';
import LeadTools from './components/group/LeadTools';
import LocationsTable from './components/group/LocationsTable';
import AdminTools, { RecordingBar } from './components/admin/AdminTools';
import AddPlaceSheet, { PlacingBar } from './components/admin/AddPlace';
import { ADD_PLACE_PROBLEMS, REMOVE_PLACE } from './copy/addPlace';
import { useCampusPlaces } from './hooks/useCampusPlaces';
import { isGrounds, withinAdminSave } from './utils/campusPlaces';
import { newCampusPlaceId } from './utils/campusPlacesStore';
import JoinRequests from './components/group/JoinRequests';
import ActivityLog from './components/group/ActivityLog';
import BlockedList from './components/group/BlockedList';
import FriendRequests from './components/group/FriendRequests';
import { useFriends } from './hooks/useFriends';
import { exportActivityLog } from './utils/activityLogExport';
import { MembersEmpty, MembersHeading, MembersLoading } from './components/group/MembersHeading';
import { LeaveGroupButton, LeaveGroupConfirm } from './components/group/LeaveGroup';
import { LeaveRequestWaiting } from './components/group/LeaveRequestStatus';
import { useLeaveRequests } from './hooks/useLeaveRequests';
import { useDiscoverable } from './hooks/useDiscoverable';
import { useNearbyScan } from './hooks/useNearbyScan';
import { useNearbyAvailable } from './hooks/useNearbyAvailable';
import { DiscoverableIndicator, DiscoverableToggle, InvitePrompt, NearbyButton, NearbySheet } from './components/nearby/Nearby';
import { NEARBY_ENABLED } from './utils/nearby';
import { GROUP_HEADER, GROUP_TABS, MEMBERS as GROUP_MEMBERS, MEMBERS_LIST as GROUP_MEMBERS_LIST, REFRESH_FAILED, SOS_CONTROLS, ROLE_REFUSED, ACTIVITY_LOG, LEAD_TOOLS, FRIENDS, TIMED_PRIVACY, LEAVE_REQUEST, NEARBY } from './copy/group';
import { FindingLocation, LocationProblemCard, MeetingPointBanner } from './components/map/MapBanners';
import { TABS } from './copy/map';
import { mapStylesFor } from './utils/mapStyles';
import MemberMarker from './components/MemberMarker';
import { MARKERS } from './copy/map';
import { distanceLabel } from './copy/place';
import { useResolvedTheme } from './theme/useResolvedTheme';
import { registerThemeSettle, registerThemePrepare } from './theme/theme';
import CameraExplainer from './components/CameraExplainer';
import LocationExplainer from './components/LocationExplainer';
import { locationKnownAllowed, locationPermissionGranted, rememberLocationAllowed } from './utils/locationPermission';
import { cameraKnownAllowed, cameraPermissionGranted, rememberCameraAllowed } from './utils/cameraPermission';
import { NOTICES, OS_NOTICES } from './copy/notices';
import { AUTH_PROBLEMS, CREATE_ACCOUNT, LOBBY, NAME_NEEDED, NOT_APPROVED, RESET, RESUME, SIGN_IN, WAITING, YOURE_IN, firstNameOf } from './copy/access';
import { authProblem } from './utils/authProblems';
import ARCompass from './ARCompass';
import { arTargetForMember, followArTarget, isArFocused } from './utils/arTags';
import { arRoutePathFor, arSelectedPlaceFor } from './utils/arRoadLine';
import { useDeviceHeading } from './hooks/useDeviceHeading';
import { DEFAULT_AR_FEATURE_OVERRIDES } from './utils/arFeatures';

import { useLiveHeading } from './hooks/useLiveHeading';
import { useWaypointNavigationLine, ROUTE_COLOR, ROUTE_CASING_COLOR } from './hooks/useWaypointNavigationLine';
import { useWalkingRoute } from './hooks/useWalkingRoute';
import { formatDistanceMeters, formatDurationMinutes } from './utils/walkingRoute';
import LiveLocationMarker, { NAVIGATING_SPEED_MPS } from './LiveLocationMarker';
import GhostMemberMarker from './GhostMemberMarker';
import WaypointMarker from './components/WaypointMarker';
import BuildingMarker from './components/BuildingMarker';
import SosTrigger from './components/SosTrigger';
import SosOverlay from './components/SosOverlay';
import UpdateModal from './components/UpdateModal';
import LiveUpdateToast from './components/LiveUpdateToast';
import BottomTabBar from './components/BottomTabBar';
import CommsFeed from './components/CommsFeed';
import { CodeTiles, CodeInput } from './components/SquadCode';
import SquadMemberCard from './components/SquadMemberCard';
import { locateTarget, sortByDistance } from './utils/direction';
import { notify, dismiss as dismissNotice } from './utils/notify';
import { logNavBuild } from './utils/navBuild';
import { rallyAction, rallyIsAt } from './utils/rallyAction';
import { mapEngineStatus } from './utils/mapEngineStatus';
import { isMapAttached } from './utils/mapAttached';
import { focusMapOn, registerMapDriver, MAP_FOCUS_BUILDING_ZOOM, MAP_FOCUS_RALLY_ZOOM, FOCUS_ZOOM_LEVEL, FOCUS_HIGHLIGHT_MS } from './utils/mapFocus';
import { useIncomingSos } from './hooks/useIncomingSos';
import { useClosedAppSos } from './hooks/useClosedAppSos';
import { useAppUpdate } from './hooks/useAppUpdate';
import { useLiveUpdate } from './hooks/useLiveUpdate';
import { useBackButtonGuard } from './hooks/useBackButtonGuard';
import { pushBackHandler } from './utils/backHandlers';
import { useBlurOnKeyboardHide } from './hooks/useBlurOnKeyboardHide';
import { useWifiFusion } from './hooks/useWifiFusion';
import { useBackgroundSharing } from './hooks/useBackgroundSharing';
import { useTimedPrivacy } from './hooks/useTimedPrivacy';
import { TIMED_PRIVACY_ENABLED, MAX_HOLD_MINUTES, wholeMinutes } from './utils/timedPrivacy';
import { stopBackgroundSharing, LocusBackground } from './utils/backgroundSharing';
import { rememberGroup, rememberedGroup, forgetGroup } from './utils/rememberedGroup';
import { useIndoorView } from './hooks/useIndoorView';
import { WIFI_POSITIONING_ENABLED, SHOW_INDOOR_POSITION_TO_SQUAD } from './utils/positionSource';
import { buildingAt, isOnOtherFloor, memberFloorTag } from './utils/indoorView';
import { ConfidenceHalo, FloorTag } from './components/IndoorMarkers';
import FloorPicker from './components/FloorPicker';
import WifiReadout from './components/WifiReadout';
import { useIsMobile } from './hooks/useIsMobile';
import { usePanelMotion, PANEL_HEIGHT } from './hooks/usePanelMotion';
import { haptic } from './utils/haptics';
import { PANEL_SPRING, fade } from './utils/motion';
import { LAYER } from './utils/layers';
import { deriveGhostMembers, GHOST_FADE_MS } from './utils/ghostProjection';
import { generateRandomSquadCode } from './utils/squadCode';
import { createSosOutbox } from './utils/sosOutbox';
import { manageSendQueue } from './utils/sendQueue';
import { rememberLeave, pendingLeave, forgetLeave } from './utils/pendingLeave';
import { SOS_HELD, SOS_UNCONFIRMED, SOS_SENT, SOS_DROPPED, SOS_REFUSED, PING_REFUSED } from './copy/emergency';

// Leaflet (+ react-leaflet) is a real chunk of weight that's only needed if
// Google Maps fails to load — code-split it so the common path never pays
// for it.
const TacticalLeafletMap = React.lazy(() => import('./components/TacticalLeafletMap'));
// --- ADDED: FIREBASE AUTH ---
import { auth, googleProvider } from './firebase';
import {
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  signInWithEmailAndPassword,       // <-- Required for standard Login
  createUserWithEmailAndPassword,
  updateProfile,    // <-- Required for new Registration
  sendPasswordResetEmail
} from 'firebase/auth';

// Capacitor's Android/iOS WebView serves the bundled app from "https://localhost" by
// default, which is indistinguishable from a real local dev server by hostname alone.
// Without this check, the native app would try to hit a "backend" on the phone itself
// and never reach the real server at all. Capacitor.isNativePlatform() is the only
// reliable way to tell "actually running inside the app" apart from "actually on localhost".
const BACKEND_URL = import.meta.env.VITE_BACKEND_URL
  || (!Capacitor.isNativePlatform() && window.location.hostname === 'localhost'
    ? 'http://localhost:5000'
    : 'https://locus-1-896t.onrender.com');

const socket = io(BACKEND_URL, {
  transports: ['websocket'],
  upgrade: false
});

// Positions, heartbeats and the latency probe: dropped while there is no connection rather than
// saved up (utils/sendQueue.js), since the next one is fresh anyway. Test sockets have no volatile.
const emitLive = (...args) => (socket.volatile ?? socket).emit(...args);
// Whatever else is saved up while offline is capped, aged out and sent back in batches.
if (socket.io?.on) manageSendQueue(socket);
// The phone says its network has gone: the connection is dropped at once, and socket.io starts
// trying to reconnect, rather than it looking alive until its heartbeat runs out (up to 15 s).
if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => socket.io?.engine?.close());
  window.addEventListener('online', () => {
    if (!socket.connected) socket.connect();
  });
}

// A Leave or sign-out tapped while offline (utils/pendingLeave.js) goes first on the next
// connection, with the sign-in proof kept for it: that connection is on no roster, so a bare
// 'leave-squad' would remove nobody. Registered before App's own 'connect' handler (a rejoin).
socket.on('connect', () => {
  const leave = pendingLeave();
  if (!leave) return;
  forgetLeave();
  socket.emit('leave-squad', { roomCode: leave.roomCode, idToken: leave.idToken });
});
// Leaving, or signing out of, a Group. Connected, as it always was. Offline, the Leave is kept
// with sign-in proof to send once back (above); the screen leaves at once either way.
const sendLeave = async (roomCode) => {
  if (socket.connected) {
    socket.emit('leave-squad');
    return;
  }
  const uid = auth.currentUser?.uid;
  if (!roomCode || !uid) return;
  let idToken = null;
  try {
    idToken = await auth.currentUser.getIdToken();
  } catch {
    // Offline with a token too old to use: the server can't be told who is leaving.
  }
  if (idToken) rememberLeave({ roomCode, uid, idToken });
};

// Every join carries proof of who is asking: the server takes the uid from this Firebase ID
// token, never from the payload (backend/server.js, WHO IS ON EACH CONNECTION). The last join
// is kept so that one the server refused can be tried once more with a fresh token.
let lastJoin = null;
let joinRetried = false;
const emitJoin = async (payload, { retry = false } = {}) => {
  lastJoin = payload;
  if (!retry) joinRetried = false;
  // Back into the Group they had left offline, before that Leave could be sent: it is void.
  const leave = pendingLeave();
  if (leave && leave.roomCode === payload.roomCode && leave.uid === payload.user?.uid) forgetLeave();
  // Nobody signed in to Firebase, so no token to fetch: sent as it is, at once.
  if (!auth.currentUser) {
    socket.emit('request-join', payload);
    return;
  }
  let idToken;
  try {
    idToken = await auth.currentUser.getIdToken(retry);
  } catch {
    // No token to be had right now: the server decides what a join without one gets.
  }
  // Someone else signed in while the token was fetched: this join is no longer theirs to send.
  const signedIn = auth.currentUser?.uid;
  if (signedIn && signedIn !== payload.user?.uid) return;
  socket.emit('request-join', { ...payload, idToken });
};

// The Emergency alert's way out (utils/sosOutbox.js): straight to the group when it can be
// reached, held until this phone is back in its group when it can't. One per app, like the socket.
const sosOutbox = createSosOutbox(socket);

// Baked in at Vite build time from .env's VITE_GOOGLE_MAPS_API_KEY (gitignored) —
// never hardcode this. The Capacitor/Android build reads the same key separately from
// android/local.properties (see AndroidManifest.xml's MAPS_API_KEY meta-data placeholder).
const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

// How long the old ping and lost-connection banners stayed up; their notices keep it.
const OLD_BANNER_MS = 6000;

if (!GOOGLE_MAPS_API_KEY) {
  // Say this out loud. Without a key Google would still "work" — it just renders a
  // watermarked "For development purposes only" map — which looks like an app bug
  // rather than a missing build secret. The app uses the keyless Leaflet engine
  // instead; this line explains why the map looks different from the Google one.
  console.warn(
    '[SYS_MAP] No VITE_GOOGLE_MAPS_API_KEY set — satellite will use the keyless Leaflet/Esri view. ' +
    'For Google satellite, put a billing-enabled Maps JavaScript API key in SRM-Locator-main/.env (see .env.example).'
  );
}

const SRM_KTR_COORDS = { lat: 12.8237, lng: 80.0444 };

// --- COMMANDER TELEMETRY SYNC ---
// How long SYNC_TELEMETRY waits for the server before saying it got no answer.
const TELEMETRY_SYNC_TIMEOUT_MS = 8000;
// What the server's refusals ('request-telemetry' in backend/server.js) mean to the Commander.
const TELEMETRY_SYNC_REFUSALS = {
  'not-owner': REFRESH_FAILED.notLead,
  'not-in-squad': REFRESH_FAILED.notInGroup,
};
// A telemetry value that is a real number, or null (never something toFixed() throws on).
// The square glass buttons down the map's right edge (recenter, locate, satellite, settings).
const finiteOrNull = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null);
// A member's battery for the telemetry matrix: the first real reading of the heartbeat's
// `batteryLevel` ("77%") or update-location's `battery` (77). With neither there is no
// reading, and it is grey, not the green of a healthy battery: a member with no heartbeat
// yet, and the server's own 'Unknown' placeholder (which also used to win over a real
// `battery` number), both showed a green UNKNOWN.
const batteryReading = (cacheData) => {
  for (const raw of [cacheData?.batteryLevel, cacheData?.battery]) {
    const percent = typeof raw === 'number' ? raw : parseInt(raw, 10);
    if (Number.isFinite(percent)) {
      return { text: `${percent}%`, color: percent < 20 ? 'text-warning' : 'text-success' }; // low: amber, never red
    }
  }
  return { text: 'UNKNOWN', color: 'text-text-secondary' };
};

// --- MAP STYLE / OPTION CONSTANTS ---
// Deliberately module-scope: google-map-react shallow-compares the `options` prop,
// so these must keep a stable identity across renders. Rebuilding them inside the
// component made every render look like an options change and triggered a full
// map.setOptions() restyle each time.
// Settings Google takes only when a map is made. Given again to a map that has drawn, even
// unchanged, Google throws "Setting map 'renderingType' after instantiation is not supported."
// (the full-screen crash on 2026-10-25), so these never go into a later setOptions.
const GOOGLE_CREATION_OPTIONS = {
  renderingType: 'VECTOR',
};

const BASE_MAP_OPTIONS = {
  zoomControl: false, mapTypeControl: false, fullscreenControl: false, streetViewControl: false,
  mapTypeId: 'roadmap',
  tilt: 0,
  gestureHandling: 'greedy', // single-finger drag pans immediately — no "use two fingers" cooperative-mode fight
};

const SATELLITE_MAP_OPTIONS = {
  zoomControl: false, mapTypeControl: false, fullscreenControl: false, streetViewControl: false,
  mapTypeId: 'hybrid', // This triggers the real satellite imagery
  tilt: 0,
  gestureHandling: 'greedy',
  styles: [], // Clear custom styles so the photos show up
};

// The roadmap's light and dark styles are in utils/mapStyles.js, chosen by the app's theme.

// --- LOADING AND SIGN-IN (redesign P3; words in src/copy/access.js) ---
// The loading screen is src/components/access/BootScreen.jsx.

// Which field a sign-in problem is about, so that field is outlined too. (A plain object:
// `Map` in this file is lucide's map icon.)
const PROBLEM_FIELD = {
  [AUTH_PROBLEMS.wrongCredentials]: 'password',
  [AUTH_PROBLEMS.weakPassword]: 'password',
  [AUTH_PROBLEMS.noAccount]: 'email',
  [AUTH_PROBLEMS.badEmail]: 'email',
  [AUTH_PROBLEMS.emailInUse]: 'email',
  [AUTH_PROBLEMS.missingEmailForReset]: 'email',
  [AUTH_PROBLEMS.missingName]: 'name',
};

// Sign in, create an account, and "reset link sent". A problem shows in an amber message above
// the fields, with the field it is about outlined; it used to be a notice in the corner that
// timed out. While signing in, the fields grey out and the button says so (it used to be a
// full-screen "LINKING..." overlay).
const AuthTerminal = ({
  email, setEmail, password, setPassword, showPassword, setShowPassword, executeAuthDirective, loginMethod, username, setUsername, latency
}) => {
  const [screen, setScreen] = useState('sign-in'); // 'sign-in' | 'create' | 'reset-sent'
  const [problem, setProblem] = useState(null);
  const busy = Boolean(loginMethod);
  const creating = screen === 'create';
  const problemField = problem ? PROBLEM_FIELD[problem] : undefined;
  const go = (next) => { setScreen(next); setProblem(null); };
  // Back from Create account or "reset link sent" returns to Sign in (it used to leave the app).
  const onSubScreen = screen !== 'sign-in';
  useEffect(() => {
    if (!onSubScreen) return undefined;
    return pushBackHandler(() => { setScreen('sign-in'); setProblem(null); return true; });
  }, [onSubScreen]);

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setProblem(AUTH_PROBLEMS.missingEmailForReset);
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      go('reset-sent');
    } catch (error) {
      console.error('Password reset error:', error.code);
      setProblem(authProblem(error, 'reset'));
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setProblem(null);
    setProblem(await executeAuthDirective('email', creating));
  };

  const words = creating ? CREATE_ACCOUNT : screen === 'reset-sent' ? RESET : SIGN_IN;
  const eye = (
    <IconButton
      label={showPassword ? SIGN_IN.hidePassword : SIGN_IN.showPassword}
      icon={showPassword ? EyeOff : Eye}
      onClick={() => setShowPassword(!showPassword)}
    />
  );

  return (
    <div
      className="relative min-h-[100dvh] bg-bg text-text font-ui px-5 flex flex-col"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 3rem)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 1.5rem)' }}
    >
      {/* Round trip to the server, when one has been measured (after leaving a group). */}
      {latency > 0 && (
        <p className="absolute right-5 text-caption text-text-secondary tabular-nums" style={{ top: 'calc(env(safe-area-inset-top) + 1rem)' }}>
          {SIGN_IN.connection(latency)}
        </p>
      )}

      <main className="w-full max-w-md mx-auto flex-1">
        <BrandMark />
        <h1 className="mt-6 text-display">{words.title}</h1>
        <p className="mt-2 text-body text-text-secondary">{words.intro}</p>

        {screen === 'reset-sent' ? (
          <div className="mt-6 flex flex-col gap-5">
            <InlineMessage tone="success">
              {RESET.sent(email.trim()).map((part, i) => (i === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part))}
            </InlineMessage>
            <TextField label={SIGN_IN.email} type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            <Button block size="large" onClick={() => go('sign-in')}>{RESET.back}</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-6 flex flex-col gap-5" noValidate>
            {problem && <InlineMessage>{problem}</InlineMessage>}
            {creating && (
              <TextField
                label={CREATE_ACCOUNT.name}
                hint={CREATE_ACCOUNT.nameHint}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                maxLength={15}
                autoComplete="name"
                invalid={problemField === 'name'}
                disabled={busy}
              />
            )}
            <TextField
              label={SIGN_IN.email}
              type="email"
              placeholder={SIGN_IN.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              invalid={problemField === 'email'}
              disabled={busy}
            />
            <TextField
              label={SIGN_IN.password}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={creating ? 'new-password' : 'current-password'}
              hint={creating ? CREATE_ACCOUNT.passwordHint : undefined}
              trailing={eye}
              invalid={problemField === 'password'}
              disabled={busy}
            />
            {!creating && (
              <div className="flex justify-end -mt-2">
                <Button variant="plain" onClick={handleForgotPassword} disabled={busy}>{SIGN_IN.forgotPassword}</Button>
              </div>
            )}
            <Button type="submit" block size="large" aria-busy={busy || undefined} icon={busy ? Loader2 : null} className={busy ? '[&>svg]:animate-spin' : ''}>
              {busy ? (creating ? CREATE_ACCOUNT.submitting : SIGN_IN.submitting) : words.submit}
            </Button>
          </form>
        )}
      </main>

      <p className="w-full max-w-md mx-auto mt-8 flex flex-wrap items-center justify-center gap-x-1 text-body text-text-secondary">
        {creating ? CREATE_ACCOUNT.haveAccount : SIGN_IN.newHere}
        <Button variant="plain" onClick={() => go(creating ? 'sign-in' : 'create')} disabled={busy}>
          {creating ? CREATE_ACCOUNT.toSignIn : SIGN_IN.toCreate}
        </Button>
      </p>

      {/* TACTICAL BYPASS: Google Auth Disabled for Mobile WebViews. Enforcing Email/Passkey only.
          (executeAuthDirective('google') still exists; nothing offers it.) */}
    </div>
  );
};

const App = () => {
  const [isSatellite, setIsSatellite] = useState(false);
  const [latency, setLatency] = useState(0);
  const [username, setUsername] = useState('');
  // The name asked for when an account has none (NAME_NEEDED).
  const [nameDraft, setNameDraft] = useState('');
  const [nameState, setNameState] = useState({ saving: false, failed: false });
  // --- MOBILE VIEW STATE ---
  // Controls which panel is active on mobile bottom HUD: 'grid' | 'matrix' | 'squad' | 'cmd'
  const [mobileView, setMobileView] = useState('grid');
  const [optionsMemberId, setOptionsMemberId] = useState(null);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  // When the member list last came in from the server; null until it has, in this group.
  const [rosterAt, setRosterAt] = useState(null);
  // Phone layout and the squad/matrix sheet (see the Sidebar Panel below).
  const isMobile = useIsMobile();
  const reduceMotion = useReducedMotion();
  const sheetOpen = mobileView === 'matrix' || mobileView === 'squad';
  const sheetRef = useRef(null);
  // --- TACTICAL WAYPOINT STATE ---
  const [activeWaypoint, setActiveWaypoint] = useState(null);
  // Squad-wide SOS beacons this client hasn't acknowledged yet: a queue, one overlay
  // on screen at a time (see useIncomingSos). Live beacons arrive as 'sos-received';
  // ones missed while offline/reconnecting are replayed after requestSosSync().
  const {
    current: incomingSos,
    pendingCount: pendingSosCount,
    position: sosPosition,
    total: sosTotal,
    acknowledge: acknowledgeSosOnSocket,
    requestSync: requestSosSync,
    receive: receiveSos,
    clear: clearIncomingSos,
  } = useIncomingSos(socket);
  // SOS that was heard while the app was closed: a tapped notification arrives as an alert here,
  // the notification goes once the overlay shows it, and acknowledging reaches the server even
  // before this phone has rejoined its Group (hooks/useClosedAppSos.js).
  const acknowledgeSos = useClosedAppSos({ current: incomingSos, pendingCount: pendingSosCount, receive: receiveSos, acknowledge: acknowledgeSosOnSocket });

  // An Emergency alert held for want of a connection (utils/sosOutbox.js): the button reads
  // "Waiting", and a notice says "Waiting for connection" until it goes, or can't.
  const [sosHeld, setSosHeld] = useState(false);
  const heldNoticeRef = useRef(null);
  const sentNoticeRef = useRef(null); // the "alert sent" notice, taken back if the server refuses
  useEffect(() => {
    sosOutbox.reset(); // a fresh app: nothing held, not in a group yet
    const unsubscribe = sosOutbox.subscribe(({ held, event, reason, late, withLocation }) => {
      setSosHeld(held);
      if (heldNoticeRef.current !== null) dismissNotice(heldNoticeRef.current);
      heldNoticeRef.current = null;
      if (event === 'held') {
        heldNoticeRef.current = notify.warning(SOS_HELD.title, { body: SOS_HELD.body, duration: 0, safety: true });
        return;
      }
      // Sent, and no word from the server yet: it keeps going, and this stays up until it has.
      if (event === 'unconfirmed') {
        heldNoticeRef.current = notify.warning(SOS_UNCONFIRMED.title, { body: SOS_UNCONFIRMED.body, duration: 0, safety: true });
        return;
      }
      if (event === 'sent') {
        // Said only once it has gone (E3). No buzz of its own: sending feels as it always did.
        const mode = telemetryModeRef.current;
        const stillLine = mode === 'FROZEN' ? SOS_SENT.stillPaused : mode === 'GHOST' ? SOS_SENT.stillHidden : null;
        const body = [late ? SOS_SENT.late : null, withLocation ? SOS_SENT.withLocation : SOS_SENT.noLocation, stillLine].filter(Boolean).join(' ');
        sentNoticeRef.current = withLocation
          ? notify.success(SOS_SENT.title, { body, haptic: false })
          : notify.warning(SOS_SENT.noLocationTitle, { body, haptic: false });
      }
      if (event === 'dropped') notify.warning(reason === 'gone' ? SOS_DROPPED.gone : SOS_DROPPED.left, { duration: 0, safety: true });
    });
    return unsubscribe;
  }, []);

  // The Group's switches as the server last said (backend/groupSettings.js, 'group-settings'),
  // and its answer to each SOS this phone sent ('alert-result'). A refused SOS takes back the
  // "sent" notice and says why: the cooldown (with the time left), SOS switched off, or a class
  // zone. Neither was listened for before, so a refused alert still read as sent.
  const [groupSettings, setGroupSettings] = useState(null);
  useEffect(() => {
    const onSettings = (settings) => setGroupSettings(settings ?? null);
    const onResult = (result) => {
      // A Ping's answer: the "sent" sound once the server let it through, or why not. A Ping
      // the person being pinged has muted still counts as sent: they chose silence, and the
      // sender is not told (backend/server.js 'ping-user').
      if (result?.type === 'ping') {
        if (result.allowed) {
          playSonarPing();
          return;
        }
        const body = result.reasonCode === 'COOLDOWN' ? PING_REFUSED.cooldown(result.retryAfterSec ?? 1)
          : result.reasonCode === 'MEMBER_MUTED' ? PING_REFUSED.muted
            : result.reasonCode === 'GROUP_DISABLED' ? PING_REFUSED.disabled
              : result.reasonCode === 'QUIET_ZONE' ? PING_REFUSED.quietZone
                : PING_REFUSED.other;
        notify.warning(PING_REFUSED.title, { body });
        return;
      }
      // NOT_IN_GROUP only means a copy reached the server before this phone was back in its
      // Group: the outbox sends it again once it is (utils/sosOutbox.js), so it isn't a refusal.
      if (result?.type !== 'sos' || result.allowed || result.reasonCode === 'NOT_IN_GROUP') return;
      if (sentNoticeRef.current !== null) dismissNotice(sentNoticeRef.current);
      sentNoticeRef.current = null;
      const body = result.reasonCode === 'COOLDOWN' ? SOS_REFUSED.cooldown(result.retryAfterSec ?? 1)
        : result.reasonCode === 'GROUP_DISABLED' ? SOS_REFUSED.disabled
          : result.reasonCode === 'QUIET_ZONE' ? SOS_REFUSED.quietZone
            : SOS_REFUSED.other;
      notify.warning(SOS_REFUSED.title, { body, safety: true });
    };
    socket.on('group-settings', onSettings);
    socket.on('alert-result', onResult);
    return () => {
      socket.off('group-settings', onSettings);
      socket.off('alert-result', onResult);
    };
  }, []);
  // --- IN-APP UPDATER (full-APK self-update; see src/hooks/useAppUpdate.js) ---
  // Checks GitHub Releases once per cold start. Held here rather than in a leaf
  // component because the mandatory-update gate has to be able to pre-empt every
  // render branch below, including the auth screen, and because the Back-button
  // guard is a single app-wide listener.
  const appUpdate = useAppUpdate();
  // JS-only live updates (Phase 2). Independent of appUpdate above: this swaps the web
  // bundle inside the installed shell, never the APK. Its MIN_NATIVE gate is what keeps
  // a bundle off a shell too old to run it — see src/utils/liveUpdateManifest.js.
  const liveUpdate = useLiveUpdate();
  // While an SOS is up — or a mandatory update is gating the app — Android's Back
  // button/gesture does nothing (ACKNOWLEDGE / UPDATE NOW is the only way out);
  // otherwise it behaves normally. See useBackButtonGuard.
  useBackButtonGuard(Boolean(incomingSos) || appUpdate.mandatory);
  // A keyboard hidden with Back leaves its field focused, which can bring it back: let go of it.
  useBlurOnKeyboardHide();
  const [arTarget, setArTarget] = useState(null);
  // AR Scan's focus mode (utils/arTags.js isArFocused): the target whose tag was tapped to
  // show every tag again. Choosing a place again makes a new target, which is focused again.
  const [arReleasedFor, setArReleasedFor] = useState(null);
  // Back closes AR Scan (its permission screen and camera explainer too) and leaves the map
  // showing; it claims the press only while AR Scan is open, so Back means what it always did
  // everywhere else.
  const arOpen = Boolean(arTarget);
  useEffect(() => {
    if (!arOpen) return undefined;
    return pushBackHandler(() => { setArTarget(null); return true; });
  }, [arOpen]);
  // The camera explainer (components/CameraExplainer.jsx) shows before AR Scan only until the
  // camera has been allowed: known from this phone's note or the Permissions API. Continue
  // lets AR Scan open this time; the note is made once the camera actually starts.
  const [cameraAllowed, setCameraAllowed] = useState(cameraKnownAllowed);
  const [cameraExplained, setCameraExplained] = useState(false);
  const arScanReady = cameraAllowed || cameraExplained;
  useEffect(() => {
    let live = true;
    cameraPermissionGranted().then((granted) => {
      if (!live || !granted) return;
      rememberCameraAllowed();
      setCameraAllowed(true);
    });
    return () => { live = false; };
  }, []);
  // Each opening of AR Scan asks again until the camera is allowed.
  useEffect(() => { if (!arTarget) setCameraExplained(false); }, [arTarget]);
  // --- TARGETING MODE (Two-step Rally Point) ---
  const [isTargetingMode, setIsTargetingMode] = useState(false);
  // --- SYS_CONFIG STATE ---
  const [showAdminSettings, setShowAdminSettings] = useState(false);
  // The guide shows once, on first run, before sign-in; Skip and Get started both count, and
  // the phone remembers it (utils/guideSeen.js). It was shown on every cold start before.
  const [hasSeenGuide, setHasSeenGuide] = useState(guideSeen);
  const [sysConfig, setSysConfig] = useState({
    audio: true, // Settings' Alert sounds (ping and lost-connection sounds; never the Emergency alarm)
    polling: 'standard', // 'eco' | 'standard' | 'max'
    arFidelity: 'standard', // 'efficient' | 'standard' | 'realistic': AR Scan's main dial (see ARCompass)
    arFeatureOverrides: DEFAULT_AR_FEATURE_OVERRIDES // per feature; 'auto' follows arFidelity (see arFeatures.js)
  });

  // Alert sounds, for playSonarPing (called from socket handlers that are set up once).
  const alertSoundsRef = useRef(sysConfig.audio);
  alertSoundsRef.current = sysConfig.audio;
  // How LOCUS works, opened from Settings (the guide over everything else, until closed).
  const [guideOpen, setGuideOpen] = useState(false);

  // `key` is a setting's name, or 'group.name' for one entry of a nested setting
  // (arFeatureOverrides.roadLine), merged into the rest of its group.
  const toggleConfig = (key, value) => {
    const [group, name] = key.split('.');
    setSysConfig(prev => (name
      ? { ...prev, [group]: { ...prev[group], [name]: value } }
      : { ...prev, [key]: value }));
  };
  // --- COMMANDER TELEMETRY STATE ---
  const [showTelemetryModal, setShowTelemetryModal] = useState(false);
  const showTableRef = useRef(false);
  useEffect(() => { showTableRef.current = showTelemetryModal; }, [showTelemetryModal]);
  const [rawTelemetryData, setRawTelemetryData] = useState(null);
  // SYNC_TELEMETRY's own state: 'idle' | 'pending' | 'error', with the reason on error. The
  // button used to be a bare emit, so when no answer came it simply did nothing.
  const [telemetrySync, setTelemetrySync] = useState({ status: 'idle', message: null });
  // The sync attempt still waiting to be settled (by its telemetry, its acknowledgement or
  // its timeout, whichever comes first), or null.
  const pendingSyncRef = useRef(null);

  // Calculates exactly how stale a node's GPS signal is
  const getSignalFreshness = (isoString) => {
    if (!isoString) return { text: "NO_SIGNAL", color: "text-warning" }; // ordinary problems: amber, never red
    const seconds = Math.floor((new Date() - new Date(isoString)) / 1000);
    if (seconds < 10) return { text: "OPTIMAL (< 10s)", color: "text-success" };
    if (seconds < 60) return { text: `GOOD (${seconds}s ago)`, color: "text-text" };
    if (seconds < 300) return { text: `WARN (${Math.floor(seconds / 60)}m ago)`, color: "text-warning" };
    return { text: `STALE (> 5m)`, color: "text-warning" };
  };
  const memberSeenRef = useRef({}); // id -> { server: lastSeen, local: when this phone saw it change }

  const [offlineNodes, setOfflineNodes] = useState({}); // <-- NEW: Tracks dead signals
  const ghostFadeTimersRef = useRef({}); // targetId -> timeout, guards against double-scheduling a fade-out
  // Own stable identity, readable from socket callbacks that only subscribe once. Socket
  // ids change on every reconnect; this doesn't, so it's what "is this me?" is answered with.
  const myUidRef = useRef(null);

  // Shared 1Hz clock so every ghost's elapsed-time tag recomputes together instead of each
  // running its own interval. It only ticks while someone is lost, so it is set to now the moment
  // the first one is: it used to keep the time of the last tick (or of app start) until a second
  // later, and a fresh "lost connection" read short, or 0:00.
  const [ghostClockTick, setGhostClockTick] = useState(() => Date.now());
  const hasGhosts = Object.keys(offlineNodes).length > 0;
  useEffect(() => {
    if (!hasGhosts) return;
    setGhostClockTick(Date.now());
    const id = setInterval(() => setGhostClockTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasGhosts]);

  const ghostMembers = useMemo(
    () => deriveGhostMembers(offlineNodes, ghostClockTick),
    [offlineNodes, ghostClockTick]
  );

  // The place waiting on "Set as meeting point"'s confirmation, or null.
  useEffect(() => { logNavBuild(); }, []);
  const [meetingPointToConfirm, setMeetingPointToConfirm] = useState(null);
  const [rallyToClear, setRallyToClear] = useState(null); // the place whose rally point is being cleared

  // --- ADDED: ROUTING STATE ---
  const [routeStart, setRouteStart] = useState(null);
  const [routeEnd, setRouteEnd] = useState(null);
  const [routeData, setRouteData] = useState(null);
  // Full Google Maps-style turn-by-turn navigation session
  const [isNavigatingMode, setIsNavigatingMode] = useState(false);
  const leafletMapRef = useRef(null);

  // --- MODIFIED: FIREBASE AUTH STATE ---
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // --- ADMIN PATH RECORDER STATE ---
  const ADMIN_EMAIL = "vithyakrish1402@gmail.com"; //  REPLACE WITH YOUR EXACT GOOGLE LOGIN EMAIL
  const isAdmin = user?.email === ADMIN_EMAIL;
  // Every place on the map: srmDatabase.js plus the ones the admin added in the app.
  const { places: campusPlaces, added: addedPlaces, add: addCampusPlace, remove: removeAddedPlace } = useCampusPlaces(user);
  // Add Place: the admin taps the map (placing), then fills the form for that spot (draftPlace).
  const [isPlacing, setIsPlacing] = useState(false);
  const [draftPlace, setDraftPlace] = useState(null);
  const [savingPlace, setSavingPlace] = useState(false);
  const [placeProblem, setPlaceProblem] = useState(null);

  // --- GREEN LIGHT PROTOCOL: Map readiness gate ---
  const [isMapReady, setIsMapReady] = useState(false);
  // --- MAP ENGINE ROUTING ---
  // The free Leaflet/OSM map is the map, every time the app opens. Google is loaded by one
  // thing only: the first tap on satellite. Satellite is never drawn from Google tiles by the
  // free engine (against Google's terms); it switches the visible engine to the Google map.
  // Google bills per map created, so it is created once per session: hidden, not destroyed,
  // when you go back to the normal map, and shown again (the same instance) on the next tap.
  // mapFailReason is why Google was given up on (null = usable, or not yet asked for), so
  // SYS_CONFIG can say why. First reason wins; one-way per session. With Google given up
  // on, satellite falls back to Leaflet with Esri imagery.
  const [mapFailReason, setMapFailReason] = useState(GOOGLE_MAPS_API_KEY ? null : 'no-key');
  const failMapEngine = (reason) => setMapFailReason((prev) => prev ?? reason);
  const googleUsable = mapFailReason === null;
  // Set by the first satellite tap, never cleared: it is what keeps the one Google map alive.
  const [googleRequested, setGoogleRequested] = useState(false);
  const googleMounted = googleUsable && (googleRequested || isSatellite);
  useEffect(() => {
    if (googleUsable && isSatellite) setGoogleRequested(true);
  }, [googleUsable, isSatellite]);
  // Google is the visible engine only once its map is up; until then the free map stays put
  // rather than going blank for the second Google takes to load.
  const googleShown = googleMounted && isSatellite && isMapReady;
  const mapEngineFailed = !googleShown; // i.e. Leaflet is the visible engine
  const mapStatus = mapEngineStatus(mapFailReason, googleShown);
  useEffect(() => {
    if (import.meta.env.DEV && mapFailReason) console.warn(`[SYS_MAP] Google unavailable, reason: ${mapFailReason}`);
  }, [mapFailReason]);
  // Google calls window.gm_authFailure when it loaded but refused the key (website
  // restriction, billing off, API not enabled). Listen only while Google is mounted.
  useEffect(() => {
    if (!googleMounted) return;
    const previous = window.gm_authFailure;
    const handler = () => failMapEngine('key-rejected');
    window.gm_authFailure = handler;
    return () => {
      if (window.gm_authFailure === handler) window.gm_authFailure = previous;
    };
  }, [googleMounted]);

  const [isRecordingPath, setIsRecordingPath] = useState(false);
  const [recordedCoords, setRecordedCoords] = useState([]);
  const [liveSecretRoutes, setLiveSecretRoutes] = useState({
    "Tech Park_Java Green": {
      distance: "450 M", eta: "4 MINS",
      path: [{ lat: 12.825020, lng: 80.045323 }, { lat: 12.824500, lng: 80.044900 }, { lat: 12.823900, lng: 80.044600 }, { lat: 12.823348, lng: 80.044489 }]
    }
  });
  const recordingPolylineRef = useRef(null);
  // The owner's path recorder (components/admin/AdminTools.jsx): Publish asks for the two
  // buildings' names and sends the route to the group; Abort throws the points away.
  const stopRecording = () => {
    setIsRecordingPath(false);
    setRecordedCoords([]);
    if (recordingPolylineRef.current) recordingPolylineRef.current.setMap(null);
    recordingPolylineRef.current = null;
  };
  const abortRecording = stopRecording;
  const publishRecordedRoute = () => {
    const startName = prompt("Enter START Building Name (e.g., Tech Park):");
    const endName = prompt("Enter END Building Name (e.g., Java Green):");
    if (startName && endName && recordedCoords.length > 1) {
      const newRouteData = { distance: "CUSTOM", eta: "TACTICAL", path: recordedCoords };
      setLiveSecretRoutes(prev => ({ ...prev, [`${startName}_${endName}`]: newRouteData }));
      socket.emit('publish-custom-route', { key: `${startName}_${endName}`, data: newRouteData, roomCode: squadCode });
      stopRecording();
      notify.success(NOTICES.routePublished(startName, endName));
    }
  };

  // Add Place (components/admin/AddPlace.jsx): saved to Firestore, so every phone gets it.
  // Each save waits ADMIN_SAVE_TIMEOUT_MS at most, then says it is offline and gives the form
  // back. An answer for a save given up on, cancelled or replaced (an older attempt number) is
  // ignored, so no "added" turns up later over another form. The form keeps one document id, so
  // trying again saves the same place.
  const placeAttemptRef = useRef(0);
  const placeDocIdRef = useRef(null);
  const saveDraftPlace = async (fields) => {
    const attempt = ++placeAttemptRef.current;
    placeDocIdRef.current ??= newCampusPlaceId();
    setSavingPlace(true);
    setPlaceProblem(null);
    try {
      const result = await withinAdminSave(addCampusPlace(fields, placeDocIdRef.current));
      if (attempt !== placeAttemptRef.current) return;
      if (!result.ok) {
        setPlaceProblem(ADD_PLACE_PROBLEMS[result.reason] ?? ADD_PLACE_PROBLEMS.failed);
        return;
      }
      placeDocIdRef.current = null;
      setDraftPlace(null);
      notify.success(NOTICES.placeAdded(String(fields.name).toUpperCase()));
    } catch (err) {
      if (attempt !== placeAttemptRef.current) return;
      setPlaceProblem(err?.code === 'timeout' ? ADD_PLACE_PROBLEMS.offline
        : err?.code === 'permission-denied' ? ADD_PLACE_PROBLEMS.denied : ADD_PLACE_PROBLEMS.failed);
    } finally {
      if (attempt === placeAttemptRef.current) setSavingPlace(false);
    }
  };
  // Closing the form forgets any save still out, so the next form never opens on "Saving…".
  const cancelAddPlace = () => {
    placeAttemptRef.current += 1;
    placeDocIdRef.current = null;
    setSavingPlace(false);
    setIsPlacing(false);
    setDraftPlace(null);
    setPlaceProblem(null);
  };
  // The admin's Remove, after its confirmation (AdminTools). One at a time: a second tap while
  // one is out does nothing, and it too stops waiting after ADMIN_SAVE_TIMEOUT_MS.
  const [removingPlaceId, setRemovingPlaceId] = useState(null);
  const removingPlaceRef = useRef(null);
  const removePlace = async (place) => {
    if (removingPlaceRef.current) return;
    removingPlaceRef.current = place.id;
    setRemovingPlaceId(place.id);
    try {
      await withinAdminSave(removeAddedPlace(place.id));
      if (selectedItem?.id === place.id) setSelectedItem(null);
      notify.success(NOTICES.placeRemoved(place.name));
    } catch (err) {
      if (err?.code === 'timeout') notify.warning(REMOVE_PLACE.offline);
      else notify.warning(NOTICES.placeNotRemoved);
    } finally {
      removingPlaceRef.current = null;
      setRemovingPlaceId(null);
    }
  };

  const [loginMethod, setLoginMethod] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [activeTab, setActiveTab] = useState('buildings');
  const [searchQuery, setSearchQuery] = useState('');
  // The campus dots. On a phone they always show: the map has no Members/Buildings tab, so the
  // dots used to vanish once the Group tab had set it to Members and never come back. On a
  // larger screen the sidebar's Members tab still hides them.
  const buildingDotsShown = isMobile || activeTab === 'buildings';
  // The top bar's search: which buildings and places the Buildings list shows.
  const [placeQuery, setPlaceQuery] = useState('');
  // The group panel's search box has focus, so on a phone the keyboard is up and the screen is
  // short: the panel's title and the Group Lead's buttons step aside until focus leaves, so the
  // box rises clear of the Emergency button (owner, Stop 2, keyboard option 1).
  const [searchFocused, setSearchFocused] = useState(false);
  // The top bar's own search box has focus (typing there is what opens Buildings, so it stays up
  // while someone types in it, even with Buildings open; see the top bar's render).
  const [topSearchFocused, setTopSearchFocused] = useState(false);
  // The phone panel's movement (hooks/usePanelMotion.js): it slides up from behind the tab bar,
  // follows the finger, and is drawn until it has slid away.
  const panelListRef = useRef(null);
  const topBarShown = useMotionValue(1);
  const { y: panelY, opacity: panelOpacity, scrim: panelScrim, chrome: panelChrome, shown: panelShown } = usePanelMotion({
    enabled: isMobile && !isNavigatingMode,
    open: sheetOpen,
    onOpen: () => setMobileView(activeTab === 'buildings' ? 'matrix' : 'squad'),
    onClose: () => setMobileView('grid'),
    panelRef: sheetRef,
    listRef: panelListRef,
  });
  const afterTap = (stillSo, focused) => {
    const apply = () => { if (stillSo()) setSearchFocused(focused); };
    window.addEventListener('click', apply, { once: true });
    setTimeout(apply, 400);
  };
  const [selectedItem, setSelectedItem] = useState(null);

  const [users, setUsers] = useState([]);
  // AR Scan aimed at a squad member follows them as they move, instead of pointing at
  // where they stood when it was opened. followArTarget returns the same object when
  // nothing moved, so this settles without a re-render.
  useEffect(() => {
    setArTarget(prev => followArTarget(prev, users));
  }, [users]);
  const [liveLocation, setLiveLocation] = useState(null);
  const [liveAccuracy, setLiveAccuracy] = useState(null);
  // Raw m/s from geolocation's coords.speed, tracked separately from the km/h value
  // broadcast over the wire — drives this device's own LiveLocationMarker isNavigating state.
  const [liveSpeed, setLiveSpeed] = useState(0);
  const [telemetryMode, setTelemetryMode] = useState('ACTIVE');
  // Set on any geolocation error, cleared the moment a real fix comes through, so a
  // friend testing this actually finds out they're invisible to the squad instead of just
  // seeing no marker with no explanation. 'denied' when permission was refused, 'no-fix'
  // for anything else (a timeout indoors, no position available): the banner used to say
  // ACCESS DENIED for both, which sent people hunting for a permission that was granted.
  const [locationError, setLocationError] = useState(null);
  // The location explainer (components/LocationExplainer.jsx), before LOCUS first asks
  // Android for location, shown only until location is known to be allowed: from this
  // phone's note of a real fix, or the Permissions API. Until Continue, nothing asks for or
  // shares a location. Not now leaves it off, with the "Location is off" card to turn it on.
  const [locationAllowed, setLocationAllowed] = useState(locationKnownAllowed);
  // Whether the Permissions API has answered yet. Until it has, the explainer waits, so a
  // phone that already allows location never sees it flash up for a moment at launch.
  const [permissionChecked, setPermissionChecked] = useState(locationKnownAllowed);
  const [locationExplained, setLocationExplained] = useState(false);
  const [locationDeclined, setLocationDeclined] = useState(false);
  const [declinedCardDismissed, setDeclinedCardDismissed] = useState(false);
  // Bumped by "Turn on location": the location effect runs again and asks once more.
  const [locationRetry, setLocationRetry] = useState(0);
  const locationReady = locationAllowed || locationExplained;
  useEffect(() => {
    let live = true;
    locationPermissionGranted().then((granted) => {
      if (!live) return;
      setPermissionChecked(true);
      if (!granted) return;
      rememberLocationAllowed();
      setLocationAllowed(true);
    });
    return () => { live = false; };
  }, []);
  const noteRealFix = () => {
    if (locationKnownAllowed()) return;
    rememberLocationAllowed();
    setLocationAllowed(true);
  };
  const turnOnLocation = () => {
    setLocationDeclined(false);
    setDeclinedCardDismissed(false);
    setLocationExplained(true);
    setLocationError(null);
    setLocationRetry((n) => n + 1);
  };
  const onGeolocationError = (err) => {
    // Anything but a refusal (a timeout indoors, no position) means Android allowed location:
    // noted like a fix, so the explainer doesn't come back next time for want of one.
    if (err?.code !== 1) {
      rememberLocationAllowed();
      setLocationAllowed(true);
    }
    setLocationError(err?.code === 1 ? 'denied' : 'no-fix');
  };

  const [squadCode, setSquadCode] = useState('');
  const [squadMode, setSquadMode] = useState('create'); // 'create' or 'join'
  const [hasJoinedSquad, setHasJoinedSquad] = useState(false);
  // The Group this phone remembers from before the app was closed ({ code, role }), offered on
  // the way in: "Return to <Group>" or "Start fresh". Null when there is none, or once chosen.
  const [resumeOffer, setResumeOffer] = useState(null);
  // Out of the group, however it happened (left, removed, turned down, signed out): an
  // Emergency alert still held for it can't reach anyone now. (A group gone from the server
  // is dropped first, with its own words, in the 'squad-not-found' handler.)
  useEffect(() => {
    if (!hasJoinedSquad) sosOutbox.drop('left');
  }, [hasJoinedSquad]);
  // Why the lobby is showing again, when the server turned a request down (no live squad
  // under the code, the code already taken, the squad gone). Cleared by the next action.
  const [lobbyNotice, setLobbyNotice] = useState(null);
  // The code of a squad whose Commander just turned this user's request down: the lobby shows
  // "Request not approved" until they choose to try another code. (It used to be a notice.)
  const [deniedCode, setDeniedCode] = useState(null);
  // Let into a squad after waiting for approval: "You're in" shows over the map until
  // dismissed. Not for a squad you create, nor a reconnect into one you were already in.
  const [justApproved, setJustApproved] = useState(false);

  // --- MAP ENGINE FALLBACK WATCHDOG ---
  // Armed only once the map screen is actually about to render (past auth +
  // squad-join) — arming it at app boot meant the 8s clock usually expired
  // during login/registration, before <GoogleMapReact> ever got a chance to
  // mount, so it fell back to Leaflet on every real session regardless of
  // whether Google Maps would've loaded fine.
  useEffect(() => {
    // Google is only waited on once it has been asked for (a satellite tap).
    if (!user || !hasJoinedSquad || isMapReady || !googleMounted) return;
    const timeoutId = setTimeout(() => {
      if (!isMapReady) {
        console.warn('[SYS_MAP] Google Maps did not initialize in time — satellite falls back to Leaflet.');
        failMapEngine('timeout');
      }
    }, 8000);
    return () => clearTimeout(timeoutId);
  }, [user, hasJoinedSquad, isMapReady, googleMounted]);

  // Keep a code ready on the CREATE screen: on first load, on switching to CREATE, and on
  // coming back to the lobby after leaving (which clears the code). This used to be keyed
  // on squadMode alone, so leaving a squad you had created, which clears the code but
  // doesn't change the mode, left the screen on "GENERATING..." with INITIALIZE doing
  // nothing. Re-running when the code changes is harmless: it only fills an empty one.
  useEffect(() => {
    if (squadMode === 'create' && !squadCode) {
      setSquadCode(generateRandomSquadCode());
    }
  }, [squadMode, squadCode]);
  // --- SQUAD GATEKEEPER STATES ---
  const [accessStatus, setAccessStatus] = useState(null);
  const [squadRole, setSquadRole] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  // This person's role in the Group, as the server last said ('group-role', backend/groupRoles.js):
  // { roomCode, role: 'admin' | 'moderator' | 'member', moderatorIds }. Whoever holds command
  // (squadRole OWNER) is the admin; a Group made before roles makes everyone else a member.
  const [groupRole, setGroupRole] = useState(null);
  const myRole = squadRole === 'OWNER' ? 'admin'
    : groupRole?.roomCode === squadCode && groupRole.role === 'moderator' ? 'moderator' : 'member';
  // The main admin and moderators: join requests, removing, the activity log. Blocking,
  // unblocking, Admit all and making moderators are the Group's own admin's only, not a stand-in's
  // (`ownAdmin`, from a server that says; with an older server the admin keeps them, as before).
  const canModerate = myRole === 'admin' || myRole === 'moderator';
  const isOwnAdmin = myRole === 'admin' && !(groupRole?.roomCode === squadCode && groupRole.ownAdmin === false);
  const canModerateRef = useRef(false);
  canModerateRef.current = canModerate;
  const liveLocationRef = useRef(null);
  // The GPS accuracy (metres) of the latest fix, sent with every position (Nearby needs it).
  const liveAccuracyRef = useRef(null);
  // Shared with ARCompass.jsx (src/hooks/useDeviceHeading.js) so both the AR
  // targeting view and this device's own map marker read the compass the same way.
  // `heading` is throttled for rendering; `headingRef` always holds the newest
  // (smoothed) bearing. The GPS-tracking effect below intentionally does NOT list `heading` as
  // a dependency (that would tear down and re-register the geolocation watch on
  // every compass tick), so it reads the ref instead and still emits a current value.
  const { heading, headingRef, hasReading: hasHeadingReading, requestHeadingPermission } = useDeviceHeading();
  // Mirrors telemetryMode in a ref so setInterval and watchPosition callbacks
  // always read the current value — they close over the ref, not the stale state.
  const telemetryModeRef = useRef('ACTIVE');
  // Paused (FROZEN): the position the squad keeps seeing, taken the moment sharing was
  // paused: { position (positionFor's result), heading, at (epoch ms) }, or null when there
  // was no fix to take. Nothing after that moment leaves this phone as a squad position.
  const pausedPositionRef = useRef(null);
  // Whether that paused position exists, for what the screen says: paused before any fix
  // shares no spot at all, so it mustn't say the group sees your last spot.
  const [pausedHasSpot, setPausedHasSpot] = useState(false);
  // WiFi Arc Stage 6: every update-location payload takes its lat/lng/positionSource from
  // positionFor(gps). Off by default (src/utils/positionSource.js), and then it is always
  // the GPS fix with positionSource 'gps'. Safety-ping stays on GPS.
  // Stable identity, so listing it in the telemetry effect's dependencies below never
  // re-runs that effect.
  //
  // Stage 7: `indoor` is the valid indoor reading behind it (null with the flag off). While
  // there is one, your own dot is drawn at the WiFi position - the one your squad is being
  // sent - with a confidence halo. indoorView is the floor picker's purely local state:
  // nothing in it reaches positionFor. The picker shows in any building your GPS fix is
  // inside, reading or not, so an unsurveyed building gets one too (saying it has no floors).
  const wifiActive = Boolean(user && hasJoinedSquad && accessStatus === 'granted');
  const { positionFor, indoor, lastCycle } = useWifiFusion(wifiActive);
  // Background sharing: keeps this person on the Group's map after the app is closed. Does nothing
  // unless this phone's app has the sharing service, the server has it on, and the person has
  // turned it on in Settings (after agreeing to what it does).
  const backgroundSharing = useBackgroundSharing({
    uid: user?.uid,
    inGroup: wifiActive,
    hidden: telemetryMode === 'GHOST',
    roomCode: squadCode.trim().toUpperCase(),
    groupName: squadCode.trim().toUpperCase(),
    polling: sysConfig.polling,
    backendUrl: BACKEND_URL,
    getIdToken: () => auth.currentUser.getIdToken(),
    onGroupEnded: () => {
      // The Group is gone: nothing to go back to, so the lobby says so instead of offering it.
      forgetGroup();
      setResumeOffer(null);
      setLobbyNotice(LOBBY.groupEndedRestart);
    },
  });
  const gpsBuilding = useMemo(
    () => (WIFI_POSITIONING_ENABLED ? buildingAt(liveLocation)?.name ?? null : null),
    [liveLocation]
  );
  const indoorView = useIndoorView(WIFI_POSITIONING_ENABLED ? indoor : null, gpsBuilding);
  // Where your own dot goes. With an indoor reading it is shown only on your real floor's
  // tab: browsing another floor, you aren't on it.
  const selfIndoor = WIFI_POSITIONING_ENABLED && indoor ? indoor : null;
  const selfMarkerAt = selfIndoor ? { lat: selfIndoor.lat, lng: selfIndoor.lng } : liveLocation;
  const showSelfMarker = Boolean(selfMarkerAt) && !(selfIndoor && indoorView?.browsing);

  // Start listening for compass heading as soon as we're signed in — on Android
  // this needs no user gesture. On iOS 13+ this call is a silent no-op (that
  // platform requires the permission request to originate from a click handler,
  // which AR Scan's own "Start AR Scan" button still provides separately).
  useEffect(() => {
    if (user) requestHeadingPermission();
  }, [user, requestHeadingPermission]);

  // Own stable identity, mirrored into a ref so the socket listeners below — which
  // subscribe once and close over their scope — always compare against the current value.
  useEffect(() => {
    myUidRef.current = user?.uid || null;
  }, [user]);

  const handleJoinSquad = (e) => {
    // Prevent the page from refreshing if this is inside a form
    if (e && e.preventDefault) e.preventDefault();

    // Don't do anything if the input is empty
    if (!squadCode || !squadCode.trim()) return;

    joinWith(squadCode.trim().toUpperCase(), squadMode);
  };

  // A join by code: the lobby's Create or Join, a group started from Nearby (`extra.nearby`: the server
  // marks it as one), and an accepted Nearby invite (a join the server lets straight in).
  const joinWith = (targetRoom, mode, extra = {}) => {
    // 1. Send the knock to the server FIRST
    emitJoin({
      roomCode: targetRoom,
      user: { name: user.displayName, photo: user.photoURL, uid: user.uid },
      // Which of the two this is. The server used to have to guess, and guessed "create if
      // missing, join if present" for both: a JOIN for a code whose squad wasn't live yet
      // (its creator hadn't tapped INITIALIZE) made the joiner its Commander, and a CREATE
      // under a live code queued the creator for a stranger's approval.
      intent: mode === 'create' ? 'create' : 'join',
      ...extra,
    });

    setLobbyNotice(null);
    setHasJoinedSquad(true);

    if (mode === 'create') {
      //  INSTANT CLEARANCE FOR SQUAD CREATORS (0ms delay) — you can't need your
      // own approval to enter a squad you're creating.
      setAccessStatus('granted');
      setSquadRole('OWNER');
    } else {
      // Explicitly (re)set to 'pending' rather than leaving whatever accessStatus
      // already held. Without this, a user who was ever 'granted' before — e.g.
      // the owner of their own squad a moment ago — kept that stale value straight
      // through handleLeaveSquad (which didn't reset it either, fixed below), so
      // the very next join, to a squad they'd never actually been let into, showed
      // the full map immediately: the waiting-room gate below checks
      // `accessStatus !== 'granted'`, which was already false before the server
      // had said anything at all.
      setAccessStatus('pending');
      // No client-side auto-grant timeout here anymore. There used to be one
      // ("fallback if network or server response is delayed") that flipped
      // accessStatus to 'granted' after 4s no matter what — which is exactly the
      // bug this comment is describing, just on a delay instead of instant: it
      // let a joiner in whether or not the Commander had actually approved them,
      // as long as they'd waited long enough. Approval-gating is a real feature
      // here, not cosmetic, so a slow Commander should mean a slow join, not a
      // silent bypass.
    }
  };

  // SYNC_TELEMETRY / FORCE_SYNC. Always ends visibly: the matrix opens, or the button says
  // what went wrong and offers a retry. It used to be a bare emit: no timeout, and the
  // server said nothing when it wouldn't answer, so a tap could simply do nothing.
  //  - Offline, it says so at once rather than queueing the request: socket.io would
  //    replay it on the new connection ahead of the rejoin, where it is refused anyway.
  //  - The server acknowledges with { ok } or { ok: false, reason }; a server that
  //    predates that sends only the telemetry, which settles the attempt by itself.
  const requestTelemetrySync = useCallback(() => {
    if (!socket.connected) {
      pendingSyncRef.current = null;
      setTelemetrySync({ status: 'error', message: REFRESH_FAILED.notConnected });
      return;
    }
    // A refresh asked while the table is closed (Refresh locations) opens it; the table's own
    // refreshes, and the one every few seconds while it is open, only update it.
    const attempt = { opens: !showTableRef.current };
    pendingSyncRef.current = attempt;
    setTelemetrySync({ status: 'pending', message: null });
    socket.timeout(TELEMETRY_SYNC_TIMEOUT_MS).emit('request-telemetry', squadCode, (err, reply) => {
      if (pendingSyncRef.current !== attempt) return; // already settled by the telemetry itself
      pendingSyncRef.current = null;
      if (err) {
        setTelemetrySync({ status: 'error', message: REFRESH_FAILED.noResponse });
      } else if (reply?.ok) {
        setTelemetrySync({ status: 'idle', message: null });
      } else {
        setTelemetrySync({ status: 'error', message: TELEMETRY_SYNC_REFUSALS[reply?.reason] || REFRESH_FAILED.refused });
      }
    });
  }, [squadCode]);

  // The matrix's footer has always said it refreshes every 5 seconds; nothing did.
  useEffect(() => {
    if (!showTelemetryModal) return;
    const id = setInterval(() => {
      if (!pendingSyncRef.current) requestTelemetrySync();
    }, 5000);
    return () => clearInterval(id);
  }, [showTelemetryModal, requestTelemetrySync]);

  // Out of the squad: the matrix, and any sync still in flight, belong to the squad left.
  // (The matrix used to stay open and reappear, with the old squad's data, in the next.)
  useEffect(() => {
    if (hasJoinedSquad) return;
    pendingSyncRef.current = null;
    setTelemetrySync({ status: 'idle', message: null });
    setShowTelemetryModal(false);
  }, [hasJoinedSquad]);

  // ---  NETWORK LATENCY TRACKER ---
  useEffect(() => {
    if (!hasJoinedSquad) return;

    // Send a ping every 2 seconds
    const pingInterval = setInterval(() => {
      emitLive('check-ping', Date.now());
    }, 2000);

    // Listen for the bounce and calculate the round trip time
    socket.on('pong-bounce', (serverTimestamp) => {
      const rtt = Date.now() - serverTimestamp;
      setLatency(rtt);
    });

    return () => {
      clearInterval(pingInterval);
      socket.off('pong-bounce');
    };
  }, [hasJoinedSquad]);

  // In a Group with no connection: said, and kept up until it is back. Nothing said it before, and
  // a dead connection looked alive for up to 45 s. Now it is noticed within 15 s (the server's
  // heartbeat), or at once when the phone itself reports the network gone (see emitLive above).
  // A blip of under OFFLINE_NOTICE_DELAY_MS says nothing.
  useEffect(() => {
    if (!hasJoinedSquad) return;
    const OFFLINE_NOTICE_DELAY_MS = 2000;
    let timer = null;
    let notice = null;
    const onDisconnect = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!socket.connected && notice === null) notice = notify.warning(NOTICES.offline.title, { body: NOTICES.offline.body, duration: 0 });
      }, OFFLINE_NOTICE_DELAY_MS);
    };
    const onConnect = () => {
      clearTimeout(timer);
      if (notice !== null) dismissNotice(notice);
      notice = null;
    };
    socket.on('disconnect', onDisconnect);
    socket.on('connect', onConnect);
    return () => {
      socket.off('disconnect', onDisconnect);
      socket.off('connect', onConnect);
      onConnect();
    };
  }, [hasJoinedSquad]);
  // ---  UPDATED: THE DEAD MAN'S SWITCH INTERCEPTOR ---
  useEffect(() => {
    socket.on('member-signal-lost', (emergencyData) => {
      const { targetId, uid, name, photo, lastKnownLocation, timeDelta } = emergencyData ?? {};

      // Match on uid as well as socket id. The socket that died may already have been
      // superseded by the same person's newer one, in which case filtering by targetId
      // alone removes nobody and leaves the roster carrying a node the server has dropped.
      setUsers(prev => prev.filter(u => u.id !== targetId && !(uid && u.uid === uid)));

      // No position at all can only be a member sharing as Hidden (the server keeps none for them,
      // and everyone else's heartbeat always carries one). Hidden means hidden: no marker, no sound
      // and no "lost connection". Its marker used to be made with no position, which stopped the
      // free map for everyone, and the notice told the Group that someone hidden had dropped off.
      if (!Number.isFinite(lastKnownLocation?.latitude) || !Number.isFinite(lastKnownLocation?.longitude)) return;

      if (typeof playSonarPing === 'function') {
        playSonarPing();
      }

      // Store the last-known fix, undisturbed: the marker stays exactly there, marked as lost,
      // however long they are gone (deriveGhostMembers). Nothing guesses where they went.
      setOfflineNodes(prev => ({
        ...prev,
        [targetId]: {
          id: targetId,
          // Who this ghost actually is, independent of the socket that just died — this is
          // what lets it be retired when they come back on a different socket id.
          uid: uid || null,
          name,
          photo,
          lat: lastKnownLocation.latitude,
          lng: lastKnownLocation.longitude,
          battery: lastKnownLocation.batteryLevel,
          // When they were last really reported: the server notices a dead phone up to ~45 s
          // late, and says how late (timeDelta), so "last seen" counts from the real report.
          lastSeenAt: Date.now() - Math.max(0, Number(timeDelta) || 0) * 1000,
        }
      }));

      // A notice that clears itself (it replaced a blocking alert(), which froze the whole UI
      // until someone clicked OK). Six seconds and no buzz, as the old banner had.
      notify.warning(NOTICES.signalLost.body, { title: NOTICES.signalLost.title(name), duration: OLD_BANNER_MS, haptic: false });
    });

    return () => {
      socket.off('member-signal-lost');
    };
  }, []);
  // ---  ADDITION 3: TELEMETRY DATA RECEIVER ---
  // --- TACTICAL TELEMETRY DATA RECEIVER ---
  useEffect(() => {
    socket.on('telemetry-sync-complete', (data) => {
      console.log(" [SYS_SYNC] Raw Telemetry Matrix Acquired:", data);
      // The telemetry settles the sync on its own: a server that predates acknowledgements
      // sends only this, and the timeout that follows must not then report a failure.
      const attempt = pendingSyncRef.current;
      pendingSyncRef.current = null;
      setTelemetrySync({ status: 'idle', message: null });
      setRawTelemetryData(data);
      // Opened only for a refresh that asked to open it. It used to open on every reply: one
      // arriving after it was closed opened it again, and one arriving after leaving opened it in
      // the next Group, with this Group's data (leaving clears the attempt: endSquadSession).
      if (attempt?.opens) setShowTelemetryModal(true);
    });
    return () => socket.off('telemetry-sync-complete');
  }, []);
  // ---  ADDITION: MUTINY LISTENER ---
  useEffect(() => {
    socket.on('exiled', ({ reason } = {}) => {
      // 1. Tell them why (a comms-feed notice; this used to be a blocking alert())
      if (reason === 'blocked') notify.error(NOTICES.removedByLead);
      else if (reason === 'kicked') notify.error(NOTICES.removedKicked);
      else notify.error(NOTICES.removedByVote);

      // 2. Trigger your existing leave function to wipe local state and return to the join screen
      handleLeaveSquad();
    });

    // Optional: Listen for active mutiny votes against people to show a warning
    socket.on('mutiny-status', ({ targetId, votes, required }) => {
      console.log(`[MUTINY DETECTED] Node ${targetId} has ${votes}/${required} votes for exile.`);
    });

    return () => {
      socket.off('exiled');
      socket.off('mutiny-status');
    };
    // Mount-once listener registration; handleLeaveSquad is read at call time
    // via closure, not meant to retrigger this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // --- FIREBASE AUTH LISTENER ---
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        setLoginMethod(null);
      }
    });
    return () => unsubscribe();
  }, []);


  // ---  SYS_NOTIFY: REQUEST OS PERMISSIONS ---
  useEffect(() => {
    if (user && 'Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            console.log(" [SYS_NOTIFY] OS Notification link established.");
          }
        });
      }
    }
  }, [user]);

  // Helper function to fire OS-level alerts
  const triggerSystemNotification = (title, body) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      // Fires a native notification to the phone/desktop OS
      new Notification(title, {
        body: body,
        icon: '/logo_mark.jpg', // Official LOCUS emblem
        vibrate: [200, 100, 200, 100, 200], // SOS vibration pattern for Android
        tag: 'locus-alert',
        requireInteraction: true // Forces the user to click it to dismiss
      });
    }
  };
  // 1. Listen for real-time network updates from the server
  useEffect(() => {
    if (!hasJoinedSquad) return;

    socket.on('new-waypoint', (waypointData) => {
      console.log(`[SYS_NET] New Rally Point acquired:`, waypointData);
      // The in-app notice is for the others in the squad: not the one who placed it (the
      // server echoes it back to them), and not the server re-sending the rally point
      // already on the map after a reconnect.
      const shown = activeWaypointRef.current;
      const isRepeat = shown && shown.lat === waypointData?.lat && shown.lng === waypointData?.lng
        && shown.setBy === waypointData?.setBy;
      const placedByMe = Boolean(waypointData?.setBy) && waypointData.setBy === selfIdRef.current;
      setActiveWaypoint(waypointData);
      if (!isRepeat && !placedByMe) {
        const { lat, lng, setBy } = waypointData ?? {};
        notify.info(NOTICES.meetingPoint.body, {
          title: NOTICES.meetingPoint.title,
          onClick: () => focusRallyPointRef.current({ lat, lng, setBy }),
        });
      }
      triggerSystemNotification(OS_NOTICES.meetingPoint.title, OS_NOTICES.meetingPoint.body);
    });

    socket.on('remove-waypoint', () => {
      console.log(`[SYS_NET] Rally Point cleared.`);
      setActiveWaypoint(null);
    });

    socket.on('users-update', (activeUsers) => {
      // When the list last came in, for the panel's "Updated just now" (and its loading state).
      setRosterAt(Date.now());
      // When each member was last heard from, on THIS phone's clock: the moment their
      // server-side lastSeen changed. Using the server's timestamp directly would carry any
      // clock difference between the two into every "12s AGO" on the roster. Done here,
      // outside the updater below, which has to stay pure.
      const seenNow = Date.now();
      Object.entries(activeUsers ?? {}).forEach(([id, data]) => {
        if (!Number.isFinite(data?.lastSeen)) return;
        const known = memberSeenRef.current[id];
        if (!known || known.server !== data.lastSeen) memberSeenRef.current[id] = { server: data.lastSeen, local: seenNow };
      });

      // Pure: builds the new roster and nothing else. Reconciling ghosts against it used
      // to happen inline here, from inside the setUsers updater — but an updater has to be
      // a pure function of the previous state (React is free to call it more than once).
      // That reconciliation now lives in its own effect, keyed off the roster this produces.
      // Positions are shown as reported: no smoothing (the GPS Kalman filter that lagged them
      // behind, and moved them between reports, was removed in 2026-10).
      setUsers(() => {
        const formattedUsers = [];
        Object.entries(activeUsers).forEach(([id, data]) => {
          // Skip self, wrong room, and GHOST nodes (server still sends them so others
          // can see their last position, but we hide them from our own map/list).
          //
          // Self is matched on socket id *and* on uid: a reconnect mints a new socket id,
          // so for as long as the server still has the old one on file, `id === socket.id`
          // alone left this client looking at a stale copy of itself listed as a squad
          // member. Matching on uid (never on name, which isn't unique and isn't identity)
          // catches that without touching anyone else.
          if (id === socket.id) return;
          if (data.uid && myUidRef.current && data.uid === myUidRef.current) return;
          if (data.roomCode !== squadCode) return;
          // Timed holds (Stage 4): someone Hidden for a set time stays listed, with when they are
          // back and no position, rather than silently disappearing. Untimed, as before.
          if (data.status === 'GHOST' && !(TIMED_PRIVACY_ENABLED && Number.isFinite(data.holdUntil))) return;

          // A member with no fix yet (indoors, location permission denied, just approved)
          // is still a member: they belong on the roster, just not on the map. Dropping
          // them outright here is what made them vanish from both views at once.
          const hasFix = Boolean(data.lat && data.lng);

          formattedUsers.push({
            id,
            uid: data.uid || null,
            name: data.name || 'Squad Node',
            photo: data.photo,
            role: data.role || null, // 'admin' | 'moderator' | 'member' (backend/groupRoles.js)
            hasFix,
            lat: hasFix ? data.lat : null,
            lng: hasFix ? data.lng : null,
            speed: data.speed || 0,
            heading: data.heading || 0,
            battery: data.battery || 0,
            status: data.status || 'ACTIVE',
            lastSeen: memberSeenRef.current[id]?.local ?? null,
            // When a timed Pause or Hidden ends (server clock), for "Paused until 14:05".
            ...(TIMED_PRIVACY_ENABLED && Number.isFinite(data.holdUntil) ? { holdUntil: data.holdUntil } : {}),
            // WiFi Arc Stage 7: the member's building + floor, when their latest update
            // carried them (they are left out, never null, when they didn't). Absent here
            // too in that case, so their floor chip and pill go as soon as they leave
            // coverage, while the GPS-based direction finder carries on untouched.
            ...(SHOW_INDOOR_POSITION_TO_SQUAD && typeof data.building === 'string' && Number.isInteger(data.floor)
              ? { building: data.building, floor: data.floor }
              : {}),
          });
        });
        return formattedUsers;
      });
    });

    // A squadmate pinged this member: "look at me / check in", not an emergency. It used
    // to be worded as an SOS and end in a blocking alert(), which froze the whole app
    // (klaxon, sockets, map) until dismissed. Now a sonar blip plus a short notice in the
    // HUD; the OS notification only when the app isn't in view to show that notice.
    // The notice keeps the old ping banner's six seconds and, like it, doesn't buzz.
    socket.on('receive-ping', ({ senderName } = {}) => {
      // LOCUS's Do Not Disturb (utils/inAppDnd.js): the ping still shows, without a sound.
      const quiet = isInAppDnd();
      if (!quiet) playIncomingPing();

      if (document.hidden && !quiet) {
        triggerSystemNotification(OS_NOTICES.ping.title, OS_NOTICES.ping.body(senderName));
      }

      notify.info(NOTICES.ping(senderName), { kind: 'ping', duration: OLD_BANNER_MS, haptic: false });
    });
    socket.on('new-custom-route', ({ key, data }) => {
      setLiveSecretRoutes(prev => ({ ...prev, [key]: data }));
    });

    // Squad-wide SOS ('sos-received') is NOT handled here — useIncomingSos owns that
    // listener (see the hook call near the top of App). Kept separate from
    // 'receive-ping' above, the single-target member ping: conflating the two
    // made an actual emergency look like a routine ping-check. SosOverlay is the
    // entire UI response, and owns its own klaxon and vibrate() once mounted. A
    // native OS Notification would still be the only way to catch an SOS while the
    // app is backgrounded/screen-off, since in-app audio and vibrate need the app
    // running; that tradeoff is intentional, not an oversight.

    return () => {
      socket.off('users-update');
      socket.off('receive-ping');
      socket.off('new-custom-route');
      socket.off('new-waypoint');
      socket.off('remove-waypoint');
      setUsers([]);
      // The squad's Rally Point goes with it. It used to stay on the map after leaving,
      // and ride along into the next squad, which had no record of it.
      setActiveWaypoint(null);
    };
  }, [hasJoinedSquad, squadCode]);

  // --- GHOST RECONCILIATION (the other half of the dead man's switch) ---
  //
  // A ghost is filed against the socket id that went dark. On mobile the same person is
  // usually back seconds later on a brand-new socket id, so matching the returning node to
  // its ghost by socket id never matched — the ghost stayed for the rest of the session.
  // And since ghosts render after live members in both map engines, that stale grey
  // "SIGNAL LOST" pin sat directly on top of the member's live marker a few metres away:
  // the member was on the map, just buried under a ghost of themselves.
  //
  // Matching on uid — the stable identity the server now sends with both 'users-update'
  // and 'member-signal-lost' — retires the ghost as soon as its owner is live again, on
  // whatever socket they came back on. This is the same fade-out that was previously
  // inlined in the users-update handler, not a second removal path: 'member-signal-lost'
  // still solely owns creating ghosts, this solely owns retiring them.
  useEffect(() => {
    const liveIds = new Set(users.map(u => u.id));
    const liveUids = new Set(users.map(u => u.uid).filter(Boolean));
    // Own ghost too: this client can be ghosted by its own earlier socket, and it will
    // never appear in `users` (self is filtered out of the roster).
    if (myUidRef.current) liveUids.add(myUidRef.current);

    Object.values(offlineNodes).forEach(ghost => {
      const isBack = liveIds.has(ghost.id) || (ghost.uid && liveUids.has(ghost.uid));
      if (!isBack || ghost.fading || ghostFadeTimersRef.current[ghost.id]) return;

      // Fade out rather than snapping away, so a reconnect reads as a recovery instead of
      // a marker blinking out of existence.
      setOfflineNodes(prev => (prev[ghost.id] ? { ...prev, [ghost.id]: { ...prev[ghost.id], fading: true } } : prev));
      ghostFadeTimersRef.current[ghost.id] = setTimeout(() => {
        setOfflineNodes(prev => {
          const next = { ...prev };
          delete next[ghost.id];
          return next;
        });
        delete ghostFadeTimersRef.current[ghost.id];
      }, GHOST_FADE_MS);
    });
  }, [users, offlineNodes]);

  // Everything a squad session leaves on this client, cleared on the way back to the
  // lobby: by leaving, by logging out, or when the server turns the request down.
  // `nextCode` is what the lobby's code box shows next. The Commander's queue goes too: it
  // used to survive leaving, and GRANT on an old request then answered for whatever squad
  // the Commander was in by then.
  const endSquadSession = useCallback((nextCode = '') => {
    // Every way out of a Group by anyone's choice comes through here (leaving, signing out, being
    // removed, turned down, or the Group being gone): opening the app again must not offer it.
    forgetGroup();
    setHasJoinedSquad(false);
    setSquadCode(nextCode);
    setUsers([]);
    setRosterAt(null);
    setOfflineNodes({});
    // Cancel in-flight ghost fade-outs so a stray one can't fire after the squad's gone.
    Object.values(ghostFadeTimersRef.current).forEach(clearTimeout);
    ghostFadeTimersRef.current = {};
    setAccessStatus(null);
    setSquadRole(null);
    setGroupRole(null);
    setPendingRequests([]);
    setJustApproved(false);
    // And everything else that was about this Group (a fix, 2026-10-28). Each of these used to
    // carry into the next Group: its activity log and blocked list, an AR Scan or route aimed at
    // one of its members or places, its locations table, its switches and meeting point.
    setActivityLog([]);
    setShowActivityLog(false);
    setBlockedPeople([]);
    setShowBlocked(false);
    setBlockedUserIds([]);
    setShowRequestsModal(false);
    setArTarget(null);
    setRouteStart(null);
    setRouteEnd(null);
    setRouteData(null);
    setIsNavigatingMode(false);
    pendingSyncRef.current = null;
    setShowTelemetryModal(false);
    setRawTelemetryData(null);
    setFocusedMemberId(null);
    setOptionsMemberId(null);
    setShowLeaveConfirm(false);
    setGroupSettings(null);
    setActiveWaypoint(null);
    setMeetingPointToConfirm(null);
    setRallyToClear(null);
    setIsTargetingMode(false);
  }, []);

  // Signing out: the Group's state (above), and everything that was this account's, so the next
  // person to pick up the phone starts clean (a fix, 2026-10-28). Each used to survive: the
  // password in the sign-in box (with its eye showing it), a paused spot later sent as the next
  // account's position, an unanswered SOS over the sign-in screen, and the lobby's last words.
  const resetAccountState = () => {
    endSquadSession();
    setEmail('');
    setPassword('');
    setShowPassword(false);
    setUsername('');
    telemetryModeRef.current = 'ACTIVE';
    setTelemetryMode('ACTIVE');
    pausedPositionRef.current = null;
    setPausedHasSpot(false);
    clearIncomingSos();
    setLiveLocation(null);
    setLocationError(null);
    setLobbyNotice(null);
    setDeniedCode(null);
    setResumeOffer(null);
  };

  // Roles, the waiting count and the activity log (backend/groupRoles.js, joinNotify.js,
  // activityLog.js). Set up once: what they read of the moment comes through refs.
  const [activityLog, setActivityLog] = useState([]);
  const [showActivityLog, setShowActivityLog] = useState(false);
  const [blockedPeople, setBlockedPeople] = useState([]);
  const [showBlocked, setShowBlocked] = useState(false);
  const openRequestsRef = useRef(() => {});
  // The Group this phone is in, for listeners set up once: an entry about another Group (one just
  // left) used to be added to this one's log.
  const currentRoomRef = useRef('');
  useEffect(() => { currentRoomRef.current = hasJoinedSquad ? squadCode.trim().toUpperCase() : ''; }, [hasJoinedSquad, squadCode]);
  useEffect(() => {
    const onRole = (payload) => setGroupRole(payload ?? null);
    const onEntry = ({ roomCode, entry } = {}) => {
      if (!entry || (roomCode && roomCode !== currentRoomRef.current)) return;
      setActivityLog((log) => [...log, entry]);
    };
    // A burst of requests, said once, to whoever may admit (one notice, not one per request).
    const onWaiting = ({ count } = {}) => {
      if (!canModerateRef.current || !(count > 0)) return;
      notify.info(NOTICES.joinWaiting(count), { onClick: () => openRequestsRef.current() });
    };
    socket.on('group-role', onRole);
    socket.on('activity-entry', onEntry);
    socket.on('join-requests-waiting', onWaiting);
    return () => {
      socket.off('group-role', onRole);
      socket.off('activity-entry', onEntry);
      socket.off('join-requests-waiting', onWaiting);
    };
  }, []);

  // --- GATEKEEPER PROTOCOL LISTENERS ---
  // --- GATEKEEPER PROTOCOL LISTENERS (FIXED & RECONNECT SAFE) ---
  useEffect(() => {
    // The squad this client is in, or asking to join. Replies name the squad they're about,
    // and one about any other squad is stale (a request given up on, a squad left): it used
    // to be acted on anyway, so an approval from an abandoned squad flipped the role in the
    // current one, and a stale denial threw the user out of it. Replies with no roomCode
    // come from a server that predates it, and are taken as they always were.
    const currentRoom = squadCode.trim().toUpperCase();
    const isAboutThisSquad = (payload) =>
      hasJoinedSquad && (!payload?.roomCode || payload.roomCode === currentRoom);

    // Back to the lobby with the reason on screen. The code stays in the box, so a JOIN
    // can be retried as it is; a CREATE whose code was taken gets a fresh one instead.
    const returnToLobby = (notice, nextCode = squadCode) => {
      socket.emit('leave-squad');
      endSquadSession(nextCode);
      setLobbyNotice(notice);
    };

    socket.on('access-granted', (payload) => {
      if (!isAboutThisSquad(payload)) return;
      // Back in the group on this connection: an Emergency alert held while offline goes now.
      sosOutbox.markInGroup();
      if (accessStatus === 'pending') setJustApproved(true);
      setAccessStatus('granted');
      setSquadRole(payload?.role);
      // So that opening the app again, after a swipe or from the sharing notification, can offer
      // to come back here rather than start at "Create a group" with a new code.
      rememberGroup({ code: payload?.roomCode || currentRoom, role: payload?.role, uid: user?.uid });
      // Paused: a reconnect gives this phone a new socket, which the server has no position
      // for, so the squad would lose this member from map and roster. Hand it the paused
      // position again. (Live members do this with their next heartbeat.)
      // The position taken when they paused, never a newer one; same fields as ever.
      const paused = telemetryModeRef.current === 'FROZEN' ? pausedPositionRef.current : null;
      if (paused && user) {
        emitLive('update-location', {
          name: user.displayName, photo: user.photoURL,
          ...paused.position,
          speed: 0, battery: 100,
          status: 'FROZEN',
          roomCode: payload?.roomCode || currentRoom,
          heading: paused.heading,
        });
      }
      // Now (back) in the squad's room: catch up on any SOS fired while this client
      // was offline, reconnecting or awaiting approval. Asked for here, not pushed by
      // the server right after 'access-granted', which could arrive before this
      // client has finished re-rendering and be dropped on the floor.
      requestSosSync();
    });

    socket.on('access-pending', (payload) => {
      if (isAboutThisSquad(payload)) setAccessStatus('pending');
    });

    socket.on('access-denied', (payload) => {
      if (!isAboutThisSquad(payload)) return;
      // Coming back to a Group that has since blocked this person: the sharing left running for it ends.
      if (accessStatus === 'returning') stopBackgroundSharing();
      // All of that Group's state goes (endSquadSession). This used to clear only the flags, so a
      // member turned away on their way back kept its lost-member markers into the next Group.
      endSquadSession(currentRoom);
      setAccessStatus('denied');
      setDeniedCode(currentRoom);
    });

    // A JOIN for a code no live squad has. Answered this way rather than by founding a new
    // squad with the joiner as its Commander. Also sent when the squad is deleted while
    // this client is still waiting to be let in, or after a reconnect finds it gone.
    socket.on('squad-not-found', (payload) => {
      if (!isAboutThisSquad(payload)) return;
      // A reconnect found the group gone: an alert held for it can never reach anyone.
      sosOutbox.drop('gone');
      // Coming back to a Group that has ended: so is any sharing still running for it.
      if (accessStatus === 'returning') stopBackgroundSharing();
      returnToLobby(accessStatus === 'granted' || accessStatus === 'returning' ? LOBBY.ended(currentRoom) : LOBBY.notFound);
    });

    // A CREATE under a code a live squad already has. Answered this way rather than by
    // queueing the creator for that stranger squad's approval.
    socket.on('squad-code-taken', (payload) => {
      if (!isAboutThisSquad(payload)) return;
      returnToLobby(LOBBY.codeTaken, generateRandomSquadCode());
    });

    // The server would not take this join: the sign-in behind it didn't check out (tried once
    // more with a freshly minted token first), or this person has founded too many Groups lately.
    socket.on('join-refused', (payload) => {
      if (!isAboutThisSquad(payload)) return;
      if (payload.reason === 'identity' && lastJoin && !joinRetried) {
        joinRetried = true;
        emitJoin(lastJoin, { retry: true });
        return;
      }
      returnToLobby(payload.reason === 'too-many-groups' ? LOBBY.tooManyGroups : LOBBY.signInUnproven);
    });

    // One entry per request: the server re-sends a squad's queue to whoever takes over as
    // its Commander (a reconnect, a promotion), which must not stack duplicates.
    socket.on('access-request', (requestData) => {
      if (!isAboutThisSquad(requestData)) return;
      setPendingRequests(prev => [...prev.filter(p => p.targetId !== requestData.targetId), requestData]);
    });

    // The joiner aborted, asked another squad, or dropped off: nothing left to approve.
    socket.on('access-request-withdrawn', (payload) => {
      setPendingRequests(prev => prev.filter(p => p.targetId !== payload?.targetId));
    });

    socket.on('promoted-to-owner', (payload) => {
      if (isAboutThisSquad(payload)) setSquadRole('OWNER');
    });

    // This client stood in as Commander, and the Commander is back. The server no longer
    // takes Commander decisions from here, so neither may the screen: the join queue goes
    // to the Commander, and the controls with the role (see the effect on squadRole).
    socket.on('demoted-to-member', (payload) => {
      if (!isAboutThisSquad(payload)) return;
      setSquadRole('MEMBER');
      setPendingRequests([]);
      notify.info(NOTICES.leadIsBack);
    });

    // This account has just come into the Group on another phone, and the server has moved it
    // there. This phone leaves the Group screen (and stops sharing for it) and says why. It sends
    // no Leave: the person is still in the Group, on the other phone. This phone used to be cut
    // off without a word, its map frozen.
    socket.on('signed-in-elsewhere', (payload) => {
      if (!isAboutThisSquad(payload)) return;
      stopBackgroundSharing();
      endSquadSession();
      setLobbyNotice(LOBBY.signedInElsewhere);
    });

    // A stand-in holds command (the server's group-role says ownAdmin: false), but the Group is
    // not theirs: only its own Commander may re-create it after a restart.
    const standingIn = groupRole?.roomCode === currentRoom && groupRole.ownAdmin === false;
    const onConnect = () => {
      console.log("[SYS_SOCKET] Reconnected to network mainframe.");
      if (hasJoinedSquad && squadCode && user) {
        emitJoin({
          roomCode: squadCode,
          user: { name: user.displayName, photo: user.photoURL, uid: user.uid },
          // A Commander resumes their squad, which re-creates it under its code if the
          // server lost it (a restart wipes every squad). Anyone else only ever re-joins —
          // a member, a stand-in, or a joiner still waiting — and must never found a squad of
          // their own. A stand-in used to resume too, and after a restart could get there first:
          // the Group became theirs, and its real Commander waited for their approval.
          intent: accessStatus === 'granted' && squadRole === 'OWNER' && !standingIn ? 'resume' : 'join',
        });
      }
    };

    socket.on('connect', onConnect);

    return () => {
      socket.off('access-granted');
      socket.off('access-pending');
      socket.off('access-denied');
      socket.off('squad-not-found');
      socket.off('squad-code-taken');
      socket.off('join-refused');
      socket.off('access-request');
      socket.off('access-request-withdrawn');
      socket.off('promoted-to-owner');
      socket.off('demoted-to-member');
      socket.off('signed-in-elsewhere');
      socket.off('connect', onConnect);
    };
  }, [hasJoinedSquad, squadCode, user, requestSosSync, accessStatus, squadRole, groupRole, endSquadSession]);

  // What an update-location carries of where this phone is: nothing while Hidden. The status
  // still goes, so the group (and the activity log) know this member is hidden; the position
  // used to go too, every few seconds, and was relayed to everyone (2026-10 fix).
  const sharedPosition = (fix) => (telemetryModeRef.current === 'GHOST' ? {} : positionFor(fix));
  // A position goes with how accurate it is, when the phone said (none while Hidden: no position).
  const withAccuracy = (position) => (
    Number.isFinite(position?.lat) && Number.isFinite(liveAccuracyRef.current) ? { ...position, accuracy: liveAccuracyRef.current } : position
  );

  /// 2. Broadcast your live GPS data to the network
  // 2. Broadcast your live GPS data to the network
  useEffect(() => {
    if (!user || !hasJoinedSquad || accessStatus !== 'granted') return;
    // Not before the location explainer's Continue (or a known permission): see above.
    if (!locationReady) return;

    // --- ️ DYNAMIC POLLING TRANSLATOR ---
    const getPollingMs = () => {
      switch (sysConfig.polling) {
        case 'eco': return 15000;     // 15 seconds
        case 'max': return 1000;      // 1 second
        case 'standard':
        default: return 5000;         // 5 seconds
      }
    };

    const currentPollingRate = getPollingMs();
    console.log(`[SYS_CONFIG] Telemetry polling initialized at ${currentPollingRate}ms`);

    // ---  FORCE INITIAL GPS LOCK ---
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        const fix = { lat: latitude, lng: longitude };
        setLiveLocation(fix);
        liveLocationRef.current = fix;
        setLiveAccuracy(accuracy || null);
        liveAccuracyRef.current = Number.isFinite(accuracy) && accuracy > 0 ? accuracy : null;
        setLocationError(null);
        noteRealFix();

        // Paused: this effect re-runs on a settings change too, and must not leak a new fix.
        if (telemetryModeRef.current === 'FROZEN') return;
        emitLive('update-location', {
          name: user.displayName, photo: user.photoURL,
          ...withAccuracy(sharedPosition(fix)),
          speed: 0, battery: 100,
          status: telemetryModeRef.current,
          roomCode: squadCode,
          heading: headingRef.current,
        });
      },
      (err) => {
        console.log('[SYS] Initial GPS lock delayed:', err.message);
        onGeolocationError(err);
      },
      { enableHighAccuracy: true }
    );

    // ---  DYNAMIC HEARTBEAT ---
    const heartbeatInterval = setInterval(async () => {
      const currentLoc = liveLocationRef.current;
      if (!currentLoc) return;

      let currentBattery = 100;
      try {
        if ('getBattery' in navigator) {
          const battery = await navigator.getBattery();
          currentBattery = Math.round(battery.level * 100);
        }
      } catch {
        // getBattery() is unsupported in Firefox/Safari and can reject (permission,
        // insecure context) even in Chrome — fall back to the 100 default silently.
      }

      // Paused: the heartbeat (which feeds the Commander's telemetry matrix) carries the
      // paused position and the time it was taken, and no GPS report goes out at all. Both
      // used to carry the live fix every beat, so "FROZEN" never froze anything.
      const paused = telemetryModeRef.current === 'FROZEN' ? pausedPositionRef.current : null;
      if (telemetryModeRef.current === 'ACTIVE' || paused) {
        emitLive('safety-ping', {
          latitude: paused ? paused.position.lat : currentLoc.lat,
          longitude: paused ? paused.position.lng : currentLoc.lng,
          timestamp: new Date(paused ? paused.at : Date.now()).toISOString(),
          batteryLevel: `${currentBattery}%`,
        });
      }

      if (telemetryModeRef.current === 'ACTIVE') {
        emitLive('update-location', {
          name: user.displayName, photo: user.photoURL,
          ...withAccuracy(positionFor(currentLoc)),
          speed: 0, battery: currentBattery,
          status: telemetryModeRef.current,
          roomCode: squadCode,
          heading: headingRef.current,
        });
      }
    }, currentPollingRate); // <-- WIRED HERE

    // ---  LIVE GPS TRACKING ---
    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const { latitude, longitude, speed, accuracy } = position.coords;
        const fix = { lat: latitude, lng: longitude };

        setLiveLocation(fix);
        liveLocationRef.current = fix;
        setLiveSpeed(speed || 0);
        setLiveAccuracy(accuracy || null);
        liveAccuracyRef.current = Number.isFinite(accuracy) && accuracy > 0 ? accuracy : null;
        setLocationError(null);
        noteRealFix();

        let batteryLevel = 100;
        try {
          if ('getBattery' in navigator) {
            const battery = await navigator.getBattery();
            batteryLevel = Math.round(battery.level * 100);
          }
        } catch {
          // getBattery() is unsupported in Firefox/Safari and can reject (permission,
          // insecure context) even in Chrome — fall back to the 100 default silently.
        }

        if (telemetryModeRef.current === 'FROZEN') return;

        // NOTE: watchPosition still fires on physical movement. If you want strict ECO mode
        // to override movement-based updates, you'd need to clear this watch and rely purely on the interval.
        emitLive('update-location', {
          name: user.displayName, photo: user.photoURL,
          ...withAccuracy(sharedPosition(fix)),
          speed: speed ? Math.round(speed * 3.6) : 0,
          battery: batteryLevel,
          status: telemetryModeRef.current,
          roomCode: squadCode,
          heading: headingRef.current,
        });
      },
      (error) => {
        console.error(' [SYS_ERROR] Geolocation lost:', error.message);
        onGeolocationError(error);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: currentPollingRate } // <-- AND WIRED HERE
    );

    return () => {
      clearInterval(heartbeatInterval);
      navigator.geolocation.clearWatch(watchId);
    };
    // headingRef is a ref (stable identity, never triggers a re-run) — listed only
    // to satisfy exhaustive-deps now that it comes from useDeviceHeading rather
    // than a local useRef the lint rule can recognise on its own.
  }, [user, hasJoinedSquad, squadCode, accessStatus, sysConfig.polling, headingRef, positionFor, locationReady, locationRetry]); // <-- CRITICAL: ADDED TO DEPENDENCIES
  // ---  INSTANT MODE OVERRIDE ---
  // Fires the moment a telemetry button is clicked so the server gets the new
  // status immediately, without waiting for the next watchPosition tick.
  // Intentionally keyed only on telemetryMode — user/hasJoinedSquad/squadCode are
  // read for their current value at fire time, not meant to retrigger this effect
  // (the heartbeat/watchPosition effect above already re-broadcasts on those changes).
  useEffect(() => {
    const currentLoc = liveLocationRef.current;
    // Pausing takes the position the squad keeps seeing; any other mode drops it.
    if (telemetryMode !== 'FROZEN') pausedPositionRef.current = null;
    if (!currentLoc || !user || !hasJoinedSquad) {
      setPausedHasSpot(pausedPositionRef.current !== null);
      return;
    }

    const position = positionFor(currentLoc);
    if (telemetryMode === 'FROZEN') {
      pausedPositionRef.current = { position, heading: headingRef.current, at: Date.now() };
    }
    setPausedHasSpot(pausedPositionRef.current !== null);
    emitLive('update-location', {
      name: user.displayName, photo: user.photoURL,
      ...(telemetryMode === 'GHOST' ? {} : withAccuracy(position)),
      speed: 0, battery: 100,
      status: telemetryMode, // use state here — this effect re-runs when it changes
      roomCode: squadCode,
      heading: headingRef.current,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [telemetryMode]);

  // A ping someone sent this phone: on a phone, natively at full alarm volume (utils/alertSound.js),
  // else the Web Audio blip below. Settings' Alert sounds switch silences it, as it always has.
  const playIncomingPing = () => {
    if (!alertSoundsRef.current) return;
    if (!hasNativeAlertSound()) {
      playSonarPing();
      return;
    }
    playAlertSound('ping').then((played) => { if (!played) playSonarPing(); });
  };

  // LOCUS's Do Not Disturb, handed to native code once at start (it is kept on the phone), and the
  // one-time word about letting an SOS ring through the phone's own Do Not Disturb.
  useEffect(() => { shareInAppDnd(isInAppDnd()); }, []);
  useEffect(() => {
    if (accessStatus !== 'granted') return undefined;
    let live = true;
    dndAccessGranted().then((granted) => {
      if (!live || granted !== false || dndExplainedBefore()) return;
      rememberDndExplained();
      notify.info(NOTICES.dndAccess.title, { body: NOTICES.dndAccess.body, duration: 0, onClick: openDndAccessSettings });
    });
    return () => { live = false; };
  }, [accessStatus]);

  // --- PING SOUND ---
  // The short blip for a ping (sent or received) and for someone losing connection. Settings'
  // Alert sounds switch silences it. The Emergency alarm is SosOverlay's own (useAlertAudio)
  // and always plays. Read through a ref: the socket handlers that call this are set up once.
  const playSonarPing = () => {
    if (!alertSoundsRef.current) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.1);

      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.5);
    } catch {
      console.log("Audio not supported.");
    }
  };

  // A tab switch ends the route, except the one a tap on a place makes to show its card
  // (handleFocus): a building tapped mid-route used to end it without a word.
  const keepRouteRef = useRef(false);
  useEffect(() => {
    if (keepRouteRef.current) {
      keepRouteRef.current = false;
      return;
    }
    clearRoute();
  }, [activeTab]);

  const [blockedUserIds, setBlockedUserIds] = useState([]);
  const [showRequestsModal, setShowRequestsModal] = useState(false);

  openRequestsRef.current = () => {
    setShowRequestsModal(true);
  };

  // A tapped "N people waiting to join" notification (raised while the app was closed, by the
  // sharing service: android/.../JoinNotifications.java) opens the Group tab and, for whoever may
  // let them in, Join requests.
  const openGroupFromNotificationRef = useRef(() => {});
  openGroupFromNotificationRef.current = () => {
    setActiveTab('users');
    setSelectedItem(null);
    setMobileView('squad');
    if (canModerate) setShowRequestsModal(true);
  };
  useEffect(() => {
    let handle = null;
    let gone = false;
    try {
      Promise.resolve(LocusBackground.addListener('groupOpened', () => openGroupFromNotificationRef.current()))
        .then((h) => { if (gone) h?.remove?.(); else handle = h; })
        .catch(() => {});
    } catch {
      // not available in this shell
    }
    return () => { gone = true; handle?.remove?.(); };
  }, []);

  // Commander-only screens close when the role goes: a stand-in handing the squad back
  // to its returning Commander could otherwise be left looking at the join queue, or the
  // telemetry matrix, with every action on them refused. A moderator keeps the join queue
  // and the log; a member has none of them.
  useEffect(() => {
    if (squadRole === 'OWNER') return;
    setShowTelemetryModal(false);
    setShowBlocked(false);
    if (canModerate) return;
    setShowRequestsModal(false);
    setShowActivityLog(false);
    setShowBlocked(false);
  }, [squadRole, canModerate]);

  // The Group Lead's and moderators' actions. Each is checked again by the server, which says
  // when it refuses (the person acted on is the Group Lead or a moderator, or the role changed),
  // and why.
  const refused = (answer) => { if (answer && !answer.ok) notify.warning(answer.message || ROLE_REFUSED); };
  const kickMember = (targetId) => socket.emit('kick-member', { roomCode: squadCode, targetId }, refused);
  const setMemberModerator = (member, on) => socket.emit('set-moderator', { roomCode: squadCode, targetId: member.id, moderator: on }, refused);
  const admitAll = () => socket.emit('admit-all', { roomCode: squadCode }, refused);
  const openActivityLog = () => {
    setShowActivityLog(true);
    socket.emit('get-activity-log', { roomCode: squadCode }, (answer) => {
      if (answer?.ok) setActivityLog(answer.log ?? []);
      else refused(answer);
    });
  };
  const openBlocked = () => {
    setShowBlocked(true);
    socket.emit('get-blocked', { roomCode: squadCode }, (answer) => {
      if (answer?.ok) setBlockedPeople(answer.blocked ?? []);
      else refused(answer);
    });
  };
  const unblock = (uid) => socket.emit('unblock-user', { roomCode: squadCode, uid }, (answer) => {
    if (answer?.ok) setBlockedPeople(answer.blocked ?? []);
    else refused(answer);
  });
  // Trusted friends (hooks/useFriends.js): who hears this person's SOS, and whose they hear.
  const friends = useFriends(user, socket);
  const [showFriendRequests, setShowFriendRequests] = useState(false);
  const friendAction = (done) => done.then((ok) => { if (!ok) notify.warning(FRIENDS.failed); });
  // A member someone can be trusted friends with: signed in (a uid), and not a lost connection.
  const friendFor = (member) => (member?.uid && member.status !== 'GHOST' ? {
    status: friends.statusOf(member.uid),
    onAdd: (m) => friendAction(friends.ask(m)),
    onAccept: (m) => friendAction(friends.accept(m.uid)),
    onRemove: (m) => friendAction(friends.remove(m.uid)),
  } : undefined);

  const exportLog = async () => {
    const outcome = await exportActivityLog(activityLog, squadCode);
    if (outcome === 'copied') notify.info(ACTIVITY_LOG.copied);
    else if (outcome === 'failed') notify.warning(ACTIVITY_LOG.exportFailed);
  };
  // Whether this person may remove `member` (the server has the same rule): the Group Lead
  // anyone but themself, a moderator only members; nobody the Group Lead.
  const mayRemove = (member) => Boolean(member) && member.role !== 'admin'
    && (myRole === 'admin' || (myRole === 'moderator' && member.role !== 'moderator'));

  const [mapProps, setMapProps] = useState({ center: SRM_KTR_COORDS, zoom: 17 });
  const mapRef = useRef(null);

  // Tracks the map's actual on-screen zoom (pinch/scroll), separately from
  // mapProps.zoom which is only the value WE last programmatically set (e.g.
  // handleFocus jumping to zoom 19) — LiveLocationMarker's near/far state
  // needs the real thing, not just our own last command.
  const [currentZoom, setCurrentZoom] = useState(mapProps.zoom);

  // ---  TACTICAL MAP OVERRIDE: FORCE 2D TOP-DOWN ---
  // Moved here so mapProps and mapRef are declared before this runs
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setTilt(0);
    }
  }, [isSatellite, mapProps.zoom]);

  // ---  THE MASTER AUTH ENGINE ---
  // Signs in or creates the account. Returns the problem to show on the screen (an
  // AUTH_PROBLEMS sentence), or null; the screen shows it in place, not as a notice.
  const executeAuthDirective = async (method, isRegistering = false) => {
    setLoginMethod(method);

    try {
      if (method === 'google') {
        //  OAUTH OVERRIDE
        await signInWithPopup(auth, googleProvider);
      }
      else if (method === 'email') {
        // ️ SECURE ENCRYPTED CHANNEL
        if (!email || !password) {
          setLoginMethod(null);
          return AUTH_PROBLEMS.missingEmailAndPassword;
        }

        if (isRegistering) {
          // 1. Enforce Username Requirement
          if (!username.trim()) {
            setLoginMethod(null);
            return AUTH_PROBLEMS.missingName;
          }

          // 2. Create the Node in the Mainframe
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);

          // 3. Generate a unique Tactical Bot Avatar based on their username
          const generatedAvatar = `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}&backgroundColor=000000`;

          // 4. Attach the data to their Firebase Profile. The name is saved as typed. Accounts
          // made before the redesign keep the capitals they were saved with; nothing compares
          // names (members, blocks and approvals all go by uid), so the two can sit side by side.
          // Tried twice. The account exists and is signed in by now, so a failure is no longer
          // a sign-up problem: it used to be returned to a sign-up screen already gone, and the
          // nameless account showed to its group as "Squad Node". It is asked for instead
          // (NAME_NEEDED, below), before anything else.
          const profile = { displayName: username.trim(), photoURL: generatedAvatar };
          let named = false;
          for (let attempt = 0; attempt < 2 && !named; attempt += 1) {
            try {
              await updateProfile(userCredential.user, profile);
              named = true;
            } catch {
              if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 1000));
            }
          }

          // 5. Force React to recognize the newly attached data immediately
          setUser(named ? { ...userCredential.user, ...profile } : { ...userCredential.user, displayName: null });

        } else {
          // VERIFY EXISTING CREDENTIALS
          await signInWithEmailAndPassword(auth, email, password);
        }
      }
    } catch (error) {
      console.error('Sign-in error:', error.code);
      setLoginMethod(null);
      return authProblem(error, isRegistering ? 'create' : 'sign-in');
    }
    return null;
  };

  // Request to leave (Stage 5, hooks/useLeaveRequests.js). In a Group made through Nearby Join, with
  // the switch on, a member's Leave is a request; whoever holds command still leaves directly. Off,
  // or the Group not needing it, Leave is as in js-1.1.87.
  const leave = useLeaveRequests({
    socket,
    roomCode: squadCode,
    inGroup: Boolean(user && hasJoinedSquad && accessStatus === 'granted'),
    settings: groupSettings,
    canAnswer: canModerate,
    myUid: user?.uid ?? null,
    // Approved (by the Group Lead, a moderator, or the clock): back to the lobby, as after a Leave.
    onApproved: () => handleLeaveSquad(),
  });
  const leaveIsRequest = leave.needsRequest && squadRole !== 'OWNER';

  // Nearby Join (Stage 6, utils/nearby.js). Off (NEARBY_ENABLED), or the server saying Nearby is off,
  // none of it shows and nothing is sent: as in js-1.1.87 with Stages 4 and 5.
  const [nearbyServerOff, setNearbyServerOff] = useState(false);
  // Shown only once the server says it has Nearby on (hooks/useNearbyAvailable.js): until then, and
  // with an older server, the app is exactly as in js-1.1.87 with Stages 4 and 5.
  const nearbyAvailable = useNearbyAvailable({ socket, enabled: NEARBY_ENABLED });
  const nearbyOn = NEARBY_ENABLED && nearbyAvailable && !nearbyServerOff;
  const [showNearby, setShowNearby] = useState(false);
  const [nearbyAfterCreate, setNearbyAfterCreate] = useState(false);
  const discoverable = useDiscoverable({
    socket,
    enabled: nearbyOn,
    inLobby: Boolean(user) && !hasJoinedSquad,
    user,
    getIdToken: () => auth.currentUser?.getIdToken(),
    onServerOff: () => setNearbyServerOff(true),
    // The server has admitted them: the app joins that group the usual way, and is let straight in.
    onAccepted: (roomCode) => {
      setSquadMode('join');
      setSquadCode(roomCode);
      joinWith(roomCode, 'join');
    },
  });
  const nearby = useNearbyScan({ socket, roomCode: hasJoinedSquad ? squadCode.trim().toUpperCase() : null, onServerOff: () => setNearbyServerOff(true) });
  const openNearby = () => {
    setShowNearby(true);
    nearby.scan();
  };
  // Nearby from the lobby: first make sure the server has it on (a scan from no group is answered
  // 'disabled' or 'not-in-squad'), then start a group the usual way, marked as made through Nearby,
  // and scan once in.
  const startNearbyGroup = () => {
    socket.emit('nearby-scan', { roomCode: null }, (reply) => {
      if (reply?.reason === 'disabled') {
        setNearbyServerOff(true);
        notify.info(NEARBY.unavailable, { haptic: false });
        return;
      }
      const code = squadMode === 'create' && squadCode.trim() ? squadCode.trim().toUpperCase() : generateRandomSquadCode();
      setSquadMode('create');
      setSquadCode(code);
      setNearbyAfterCreate(true);
      joinWith(code, 'create', { nearby: true });
    });
  };
  useEffect(() => {
    if (!nearbyAfterCreate || !hasJoinedSquad || accessStatus !== 'granted' || squadRole !== 'OWNER') return;
    setNearbyAfterCreate(false);
    openNearby();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nearbyAfterCreate, hasJoinedSquad, accessStatus, squadRole]);
  // The Leave sheet's button: a request where one is needed, falling back to the old Leave when the
  // server says this Group does not need one (or that this person holds command).
  const confirmLeave = () => {
    setShowLeaveConfirm(false);
    if (!leaveIsRequest) {
      handleLeaveSquad();
      return;
    }
    leave.request().then((answer) => {
      if (!answer.ok && (answer.reason === 'not-required' || answer.reason === 'admin')) handleLeaveSquad();
    });
  };

  // ---  KILL SWITCH LOGOUT HANDLER ---
  const handleLogout = () => {
    // A member of a Group whose Leave is a request stays a member after signing out (the server files
    // or keeps their request): their sharing stops, and they are told so in plain words.
    if (leaveIsRequest) notify.info(LEAVE_REQUEST.signedOut, { duration: 0, haptic: false });
    stopBackgroundSharing();
    const online = socket.connected;
    const leaving = sendLeave(hasJoinedSquad ? squadCode.trim().toUpperCase() : null);
    resetAccountState();
    // Offline, only once the Leave has its sign-in proof, which signing out would take away.
    if (online) signOut(auth);
    else leaving.finally(() => signOut(auth));
  };

  // endSquadSession also resets accessStatus: without that, a stale 'granted' (e.g. from
  // owning the squad just left) survives into the next join attempt — see
  // handleJoinSquad's comment.
  const handleLeaveSquad = () => {
    stopBackgroundSharing();
    sendLeave(squadCode.trim().toUpperCase());
    endSquadSession();
  };

  // Opened again (after a swipe, or from the sharing notification) by the person who was in a
  // Group: offer it back. Read once per sign-in, and only from the lobby.
  useEffect(() => {
    if (!user?.uid || hasJoinedSquad) return;
    setResumeOffer(rememberedGroup(user.uid));
    // Only on signing in (or opening the app signed in): leaving a Group forgets it anyway.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.uid]);

  // "Return to <Group>": always asks to JOIN the Group that exists. Never a create, and never
  // 'resume' (which re-creates a Group the server lost): a Group that has ended is reported as
  // ended, in the lobby. The server still knows the person: their Group Lead role comes straight
  // back, an approved member skips approval, someone blocked is refused, someone who left asks again.
  const returnToGroup = () => {
    const offer = resumeOffer;
    if (!offer || !user) return;
    setResumeOffer(null);
    setDeniedCode(null);
    setLobbyNotice(null);
    setSquadMode('join');
    setSquadCode(offer.code);
    setAccessStatus('returning');
    setHasJoinedSquad(true);
    emitJoin({
      roomCode: offer.code,
      user: { name: user.displayName, photo: user.photoURL, uid: user.uid },
      intent: 'join',
    });
  };

  // "Start fresh": the lobby, with no Group and no sharing left running for the old one. Nothing is
  // said to the server about the Group itself, so the code still lets the person back in later.
  const startFresh = () => {
    stopBackgroundSharing();
    forgetGroup();
    setResumeOffer(null);
    setSquadMode('create'); // the lobby as on a first launch (Return switched it to joining)
    // A pause taken over from the old Group's sharing (opened again while it was paused) ends with it.
    if (telemetryModeRef.current === 'FROZEN') {
      telemetryModeRef.current = 'ACTIVE';
      setTelemetryMode('ACTIVE');
    }
    if (hasJoinedSquad) {
      socket.emit('cancel-join', { roomCode: squadCode.trim().toUpperCase() });
      endSquadSession();
    }
  };

  // Live, Paused or Hidden, chosen in the app. Background sharing follows, so the notification,
  // this screen and the Group always agree (Hidden stops it: see useBackgroundSharing).
  const changeSharingMode = (mode, { minutes = 0 } = {}) => {
    telemetryModeRef.current = mode;
    setTelemetryMode(mode);
    if (mode === 'FROZEN') backgroundSharing.pause(minutes);
    else if (mode === 'ACTIVE') backgroundSharing.resume();
  };

  // Timed Pause and Hidden (Stage 4, hooks/useTimedPrivacy.js): the server keeps the time and ends
  // it. Off (TIMED_PRIVACY_ENABLED), or the server's own switch off, Pause and Hidden are as in
  // js-1.1.87, so the app and the server can ship in either order.
  const timed = useTimedPrivacy({
    socket,
    roomCode: squadCode,
    inGroup: Boolean(user && hasJoinedSquad && accessStatus === 'granted'),
    applyMode: (mode, options) => changeSharingMode(mode, options),
  });
  // A pick in the sharing control. Live is always allowed at once (and ends a hold on the server);
  // Paused or Hidden is asked of the server, and only happens once it agrees.
  const pickSharingMode = (mode, minutes) => {
    if (!timed.active) {
      changeSharingMode(mode);
      return;
    }
    if (mode === 'ACTIVE') {
      changeSharingMode('ACTIVE');
      if (timed.hold) timed.request('ACTIVE');
      return;
    }
    timed.request(mode, minutes).then((answer) => {
      if (answer?.reason === 'disabled') changeSharingMode(mode); // the server's switch is off: as before
    });
  };

  // ... and the other way: Pause, Resume, or a pause running out, on the sharing notification.
  // The app's own mode follows, so its connection stops sending live positions over the pause
  // (it used to keep sending Live every few seconds, and the Group never saw Paused).
  const backgroundState = backgroundSharing.serviceState;
  const previousBackgroundState = useRef(backgroundState);
  useEffect(() => {
    const before = previousBackgroundState.current;
    previousBackgroundState.current = backgroundState;
    const mode = telemetryModeRef.current;
    if (backgroundState === 'paused' && mode === 'ACTIVE') {
      telemetryModeRef.current = 'FROZEN';
      setTelemetryMode('FROZEN');
      // Timed: the notification's Pause is a hold like any other, as long as what is left allows
      // (at most MAX_HOLD_MINUTES). Refused, sharing goes on: Live again, the service resumed.
      if (timed.active) {
        const minutes = Math.min(MAX_HOLD_MINUTES, timed.allowanceLeftMs == null ? MAX_HOLD_MINUTES : wholeMinutes(timed.allowanceLeftMs));
        if (minutes < 1) {
          notify.warning(TIMED_PRIVACY.refused(0));
          changeSharingMode('ACTIVE');
        } else {
          timed.request('FROZEN', minutes).then((answer) => {
            if (!answer?.ok && answer?.reason !== 'disabled') changeSharingMode('ACTIVE');
          });
        }
      }
    } else if (backgroundState === 'running' && mode === 'FROZEN') {
      if (before === 'paused') {
        telemetryModeRef.current = 'ACTIVE';
        setTelemetryMode('ACTIVE');
        if (timed.active && timed.hold) timed.request('ACTIVE');
      } else {
        // Sharing has just started while the app is paused: the service pauses too.
        backgroundSharing.pause();
      }
    }
    // Keyed on the service's state only; the mode is read at the moment it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backgroundState]);

  // The Group Lead's SOS switch and cooldown. The server sends everyone the new settings; a
  // stand-in (not the Group's own Commander) is refused, and told so.
  const changeGroupSettings = (change) => {
    socket.emit('set-group-settings', { roomCode: squadCode, ...change }, (answer) => {
      if (answer && !answer.ok) notify.warning(SOS_CONTROLS.notCommander);
    });
  };

  // The "sent" sound waits for the server's answer ('alert-result' above), which says whether
  // the cooldown or a mute stopped it.
  const sendPing = (targetId) => {
    socket.emit('ping-user', {
      targetId: targetId,
      senderName: user ? user.displayName : "Ghost_Node"
    });
    console.log(`>> Signal transmitted to Node: ${targetId}`);
  };

  const toggleBlock = (userId) => {
    setBlockedUserIds(prev => {
      if (prev.includes(userId)) return prev.filter(id => id !== userId);
      // Tell the server too — this actually removes them from the squad and bans
      // their account from rejoining, not just hiding them on this screen.
      if (isOwnAdmin) {
        socket.emit('block-user', { roomCode: squadCode, targetId: userId }, refused);
      }
      return [...prev, userId];
    });
  };

  // What the squad-wide socket handler (declared earlier, bound once per squad) needs to
  // read at tap time rather than at the time it was created.
  const activeWaypointRef = useRef(null);
  activeWaypointRef.current = activeWaypoint;
  const selfIdRef = useRef(null);
  selfIdRef.current = user?.uid || socket.id;
  const focusRallyPointRef = useRef(() => { });

  // Glides the map to a point; if no map engine has registered yet, jumps instead. Either way
  // mapProps ends up at the target, so the controlled `center`/`zoom` stay in step.
  const glideTo = (coords, zoom) => {
    const commit = () => setMapProps({ center: { lat: coords.lat, lng: coords.lng }, zoom });
    if (!focusMapOn({ lat: coords.lat, lng: coords.lng, zoom }, { onDone: commit })) commit();
  };

  // Closes the phone sheet (it covers the map) and glides to a matrix building. Shared by the
  // row tap and the row's waypoint button.
  const showBuildingOnMap = (building) => {
    if (!Number.isFinite(building?.lat) || !Number.isFinite(building?.lng)) {
      if (import.meta.env.DEV) console.warn('[matrix] building has no coordinates', building?.id);
      return false;
    }
    setMobileView('grid');
    glideTo(building, MAP_FOCUS_BUILDING_ZOOM);
    return true;
  };

  const handleBuildingTap = (building) => {
    if (!showBuildingOnMap(building)) return;
    setSelectedItem(building);
  };

  // The rally notice's tap. Looks the rally point up now, not from the notice: it may have
  // been cleared or replaced since (there is one rally point per squad, and no id to match).
  focusRallyPointRef.current = ({ lat, lng }) => {
    const live = activeWaypointRef.current;
    if (!live || live.lat !== lat || live.lng !== lng) {
      notify.info(NOTICES.meetingPoint.gone);
      return;
    }
    setMobileView('grid');
    glideTo(live, MAP_FOCUS_RALLY_ZOOM);
  };

  // The google-map-react engine's driver for utils/mapFocus.js. Leaflet registers its own.
  const googleDriverRef = useRef(null);
  useEffect(() => {
    if (!googleShown || !googleDriverRef.current) return undefined;
    return registerMapDriver(googleDriverRef.current);
  }, [googleShown]);

  // Both maps are driven by mapProps, but panning and pinching move only the visible one, so
  // on a switch the map coming up is put where the map going away was left (zoom whole for
  // Google, whose raster map takes no fraction). Nothing is rebuilt: markers and routes are
  // drawn from the same state on both.
  const wasGoogleShownRef = useRef(false);
  useEffect(() => {
    if (wasGoogleShownRef.current === googleShown) return;
    wasGoogleShownRef.current = googleShown;
    const from = googleShown ? leafletMapRef.current : mapRef.current;
    if (!isMapAttached(from)) return;
    const c = googleShown ? from.getCenter?.() : { lat: from.getCenter?.().lat?.(), lng: from.getCenter?.().lng?.() };
    const zoom = from.getZoom?.();
    if (!c || !Number.isFinite(c.lat) || !Number.isFinite(c.lng) || !Number.isFinite(zoom)) return;
    setMapProps({ center: { lat: c.lat, lng: c.lng }, zoom: googleShown ? Math.round(zoom) : zoom });
  }, [googleShown]);

  // --- FOCUS A MEMBER: the person being looked for ---
  // One action for a tapped member card (and its peek row, and "Show on map"), and for the sender
  // of an incoming SOS: the panel gets out of the way on a phone, the map glides and zooms to them
  // (utils/mapFocus.js drives whichever map engine is showing, and a touch on the map stops the
  // glide, so the user's own pan is never pulled back), and their marker is ringed on both
  // engines. The ring goes after FOCUS_HIGHLIGHT_MS, counted once no SOS is on screen, or on the
  // next tap on the map. Nothing follows them afterwards: the camera stays where it ended.
  const [focusedMemberId, setFocusedMemberId] = useState(null);
  const focusMember = (member, at = member) => {
    if (!member) return;
    if (isMobile) setMobileView('grid');
    setFocusedMemberId(member.id ?? null);
    if (Number.isFinite(at?.lat) && Number.isFinite(at?.lng)) glideTo(at, FOCUS_ZOOM_LEVEL);
  };
  useEffect(() => {
    if (!focusedMemberId || incomingSos) return undefined;
    const timer = setTimeout(() => setFocusedMemberId(null), FOCUS_HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [focusedMemberId, incomingSos]);
  // An SOS someone sends: their last position (sent with the alert) and their marker. Once per
  // alert: useIncomingSos hands over a new object only for a new alert, never on a re-render.
  useEffect(() => {
    if (!incomingSos) return;
    focusMember({ id: incomingSos.senderId }, { lat: incomingSos.lat, lng: incomingSos.lng });
    // Keyed on the alert only: focusMember reads the rest at the time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incomingSos]);

  const handleFocus = (coords, item) => {
    setMapProps({ center: coords, zoom: 19 });
    if (item) {
      // The place card shows for the Buildings tab; a dot tapped while Members was the tab
      // (the dots show on a phone whatever the tab) must switch to it or no card appears.
      // That switch keeps any route under way (keepRouteRef): only a real change of tab ends it.
      if (activeTab !== 'buildings') keepRouteRef.current = true;
      setActiveTab('buildings');
      setSelectedItem(item);
      if (isMobile) setMobileView('grid');
    }
  };

  // ---  MODIFIED: INTERCEPTS CLICKS FOR ADMIN RECORDER ---
  const handleMapClick = ({ lat, lng }) => {
    // A tap on the map lets go of the member being looked for.
    setFocusedMemberId(null);
    // 0. TARGETING MODE RALLY POINT (Mobile two-step)
    if (isTargetingMode) {
      const waypoint = { lat, lng, name: "RALLY POINT" };
      setMeetingPointToConfirm(waypoint);
      setIsTargetingMode(false);
      return;
    }

    // 1. If Admin is recording a path, save the coordinate and draw it
    if (isAdmin && isRecordingPath) {
      const newCoords = [...recordedCoords, { lat, lng }];
      setRecordedCoords(newCoords);

      // The recording line is drawn on the Google map; on the free map the points are still
      // recorded (and published) without it, rather than throwing on a missing window.google.
      if (!window.google?.maps || !mapRef.current) {
        // no Google map to draw on
      } else if (!recordingPolylineRef.current) {
        recordingPolylineRef.current = new window.google.maps.Polyline({
          path: newCoords, strokeColor: '#eab308', // Yellow for recording
          strokeOpacity: 1.0, strokeWeight: 4, map: mapRef.current
        });
      } else {
        recordingPolylineRef.current.setPath(newCoords);
      }
      return; // Stop normal click behavior
    }

    // 1b. If Admin is choosing the spot for a new place, the tap is that spot.
    if (isAdmin && isPlacing) {
      setDraftPlace({ lat, lng });
      setIsPlacing(false);
      setPlaceProblem(null);
    }
  };

  // --- TACTICAL ROUTING ENGINE ---
  // Sets the group's meeting point (publish-waypoint): only from the place card's "Set as
  // meeting point", once confirmed. Navigate used to do this too (8602d13, 2026-08-03, from
  // when it was the only way to share a place); since the redesign (P5c) it starts only
  // your own route.
  const publishSquadWaypoint = (destination) => {
    // Never a meeting point without a real position (the server refuses one too).
    if (!Number.isFinite(destination?.lat) || !Number.isFinite(destination?.lng)) return;
    const waypoint = { lat: destination.lat, lng: destination.lng, name: destination.name, description: destination.description || '' };
    setActiveWaypoint(waypoint);
    if (squadCode) {
      socket.emit('publish-waypoint', { roomCode: squadCode, waypoint });
    }
  };

  const handleWaypointSelect = (targetCoords) => {
    if (!targetCoords) return;
    if (!locationReady) {
      turnOnLocation();
    }
    const origin = liveLocation || SRM_KTR_COORDS;
    setRouteStart({ name: "MY_LOCATION", ...origin });
    setRouteEnd(targetCoords);
    calculateActualRoute({ name: "MY_LOCATION", ...origin }, targetCoords);
    setSelectedItem(null);
    setIsNavigatingMode(true);
    setMobileView('grid');
    navigationController.handleRecenter();
    if (isMapAttached(leafletMapRef.current)) {
      leafletMapRef.current.flyTo([origin.lat, origin.lng], 19, { duration: 1.0 });
    }
  };

  const openDirectoryBuilding = useStableAction(handleBuildingTap);
  const navigateDirectoryBuilding = useStableAction(handleWaypointSelect);
  const scanDirectoryBuilding = useStableAction(building => setArTarget({ lat: building.lat, lng: building.lng, name: building.name, placeId: building.id }));

  // Keep routeStart synchronized when live GPS location updates
  useEffect(() => {
    if (liveLocation && routeStart?.name === 'MY_LOCATION') {
      setRouteStart((prev) => (prev ? { ...prev, lat: liveLocation.lat, lng: liveLocation.lng } : null));
    }
  }, [liveLocation?.lat, liveLocation?.lng]);

  // --- WAYPOINT DISTANCE ENGINE ---
  // Deliberately draws no line/route on the map — the destination building is
  // highlighted on its own marker dot instead. This also means it doesn't
  // depend on Google's Directions API/DirectionsRenderer, so it works
  // identically on the Google engine and the Leaflet fallback.
  const calculateActualRoute = (start, end) => {
    // 1. Prefer a hand-recorded secret shortcut's curated distance/ETA if one exists
    const routeKey = `${start.name}_${end.name}`;
    const reverseRouteKey = `${end.name}_${start.name}`;
    const secretData = liveSecretRoutes[routeKey] || liveSecretRoutes[reverseRouteKey];
    if (secretData && start.name !== "MY_LOCATION") {
      setRouteData({
        distance: { text: secretData.distance },
        duration: { text: secretData.eta }
      });
      return;
    }

    // 2. Straight-line (Haversine) distance + an assumed walking pace
    const R = 6371e3;
    const rad = Math.PI / 180;
    const phi1 = start.lat * rad, phi2 = end.lat * rad;
    const deltaPhi = (end.lat - start.lat) * rad;
    const deltaLambda = (end.lng - start.lng) * rad;
    const a = Math.sin(deltaPhi / 2) ** 2 + Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2;
    const meters = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const WALKING_SPEED_MPS = 1.4; // ~5 km/h
    const minutes = Math.max(1, Math.round(meters / WALKING_SPEED_MPS / 60));

    setRouteData({
      distance: { text: meters > 1000 ? `${(meters / 1000).toFixed(2)} KM` : `${Math.round(meters)} M` },
      duration: { text: `${minutes} MIN${minutes === 1 ? '' : 'S'}` }
    });
  };

  // Also fired automatically on every sidebar tab switch (see the effect
  // below) — must stay a plain local reset, not touch the squad's shared
  // waypoint, or just swiping between MATRIX/SQUAD would clear everyone's
  // rally point.
  const clearRoute = () => {
    setRouteStart(null);
    setRouteEnd(null);
    setRouteData(null);
    setIsNavigatingMode(false);
  };

  // The route card's "End route" ends your own route and nothing else. It used to clear the
  // group's meeting point as well (2ec4aa8), back when Navigate was what set it; now the
  // meeting point goes only by Remove on its marker or the Group Lead's clear.



  // --- LIVE LOCATION MARKER STATE ---
  // The theme on screen, and the colours the map's lines are drawn in: Google's Polyline and
  // Leaflet's path options take literal colours, so they are read from the theme here.
  const resolvedTheme = useResolvedTheme();
  const routeColor = ROUTE_COLOR;
  const casingColor = ROUTE_CASING_COLOR;
  // How far a member is from you, for their plate on the map ("Meera · 120 m").
  const memberDistance = (u) => {
    const where = locateTarget(liveLocation, u);
    return where && !where.here ? distanceLabel(where.shownDistance) : null;
  };
  // A lost-connection member, tapped: their card says who and when they were last seen.
  // With where they were last seen, so its Navigate, Rally and AR Scan go there. It used to carry
  // no position, and Rally sent a meeting point with none to the whole Group.
  const ghostFocusItem = (ghost) => ({
    id: `ghost-${ghost.id}`,
    lat: ghost.position?.lat,
    lng: ghost.position?.lng,
    name: ghost.phase === 'expired' ? MARKERS.lastSeenTitle(ghost.name) : MARKERS.lostConnectionTitle(ghost.name),
    info: MARKERS.lastBattery(ghost.battery ?? 0),
  });
  // Movement alone (no waypoint needed) already counts as "navigating" —
  // drop the speed clause here if that should require an explicit waypoint instead.
  // Your own destination (Navigate, from where you are), or null. Building-to-building routes
  // without a fix have no live start, so no walking line.
  const personalTarget = routeStart?.name === 'MY_LOCATION' && routeEnd ? routeEnd : null;
  const isNavigating = Boolean(activeWaypoint || personalTarget) || liveSpeed > NAVIGATING_SPEED_MPS;
  const liveHeading = useLiveHeading({
    lat: liveLocation?.lat,
    lng: liveLocation?.lng,
    speedMps: liveSpeed,
    compassHeading: heading,
  });

  // Dedicated Turn-by-Turn Pedestrian Navigation Controller
  const activeNavTarget = isNavigatingMode ? (personalTarget || activeWaypoint) : null;
  const navigationController = useNavigationController({
    isNavigating: Boolean(activeNavTarget),
    destination: activeNavTarget,
    liveLocation,
    liveHeading,
    speedMps: liveSpeed,
    mapEngine: googleShown ? 'google' : 'leaflet',
    mapInstance: googleShown ? mapRef.current : leafletMapRef.current,
  });

  const userInteractionHandlerRef = useRef(() => {});
  userInteractionHandlerRef.current = () => {
    if (isNavigatingMode) navigationController.handleUserMapInteraction();
  };

  // Live walking route to the active squad waypoint — real routed path from
  // Google Directions (or OSRM on the Leaflet fallback) when available,
  // throttled so it isn't recomputed on every GPS tick, straight-line "best
  // effort" fallback otherwise. Single source of truth consumed by both the
  // Google engine's imperative Polyline below and TacticalLeafletMap's
  // declarative one, so there's only one throttling clock, not two.
  const walkingRoute = useWalkingRoute({
    engine: 'leaflet', // the route does not depend on which map is showing, or switching would redraw it
    liveLocation,
    activeWaypoint,
  });
  // The same walking route, to your own destination while you have one: the map shows that
  // line instead of the meeting point's, and so does AR Scan's road line (arRoutePathFor).
  const personalRoute = useWalkingRoute({
    engine: 'leaflet', // the route does not depend on which map is showing, or switching would redraw it
    liveLocation,
    activeWaypoint: personalTarget,
  });
  // AR Scan's third road source (focus mode): the building AR Scan is focused on, looked up
  // by the same hook and throttle (DRIFT_THRESHOLD_M / RECOMPUTE_INTERVAL_MS), from the moment
  // it is chosen until its tag is tapped or AR Scan closes; never your own destination or the
  // meeting point (arSelectedPlaceFor), so nothing changes for them.
  const arBuildings = useMemo(() => campusPlaces.filter(b => !isGrounds(b)), [campusPlaces]);
  const arFocused = isArFocused(arTarget, arBuildings, arReleasedFor);
  const arSelectedPlace = arSelectedPlaceFor(arTarget, { focused: arFocused, personalTarget, activeWaypoint });
  const arPlaceRoute = useWalkingRoute({
    engine: 'leaflet',
    liveLocation,
    activeWaypoint: arSelectedPlace,
  });
  const shownRoute = (isNavigatingMode && navigationController.activeRoute)
    ? navigationController.activeRoute
    : personalTarget
      ? personalRoute
      : walkingRoute;

  // While navigating, the line behind you disappears as you walk: only what is still ahead is
  // drawn (display only; navigation keeps the whole route).
  const drawnRoute = useMemo(() => {
    if (!isNavigatingMode || !shownRoute?.path) return shownRoute;
    return { ...shownRoute, path: trimRouteBehind(shownRoute.path, liveLocation) };
  }, [isNavigatingMode, shownRoute, liveLocation?.lat, liveLocation?.lng]);

  // Live navigation line from the operative's own position to the active
  // squad waypoint — same "no-op on Leaflet/before mount" gating as above.
  useWaypointNavigationLine(
    googleMounted && isMapReady ? mapRef.current : null,
    drawnRoute?.path,
    drawnRoute?.isRealRoute,
    routeColor,
    casingColor
  );

  // The ACTIVE_WAYPOINT_TRACKING panel prefers the real route's distance/
  // duration once one exists for this exact destination — a path around
  // buildings is often meaningfully longer than crow-flies, so the ETA is
  // only actually honest once it's real. Falls back to routeData's haversine
  // number otherwise (also what still drives building-to-building personal
  // routing, which never touches activeWaypoint at all).
  // Who may clear the Rally Point, mirroring the server's rule (clear-waypoint in
  // backend/server.js): the Commander, any of them; a member, the one they dropped. It was
  // the Commander alone, while any member can drop one.
  const canClearWaypoint = squadRole === 'OWNER'
    || Boolean(activeWaypoint?.setBy && activeWaypoint.setBy === (user?.uid || socket.id));

  // Your own route (Navigate) is yours alone: it no longer closes when the group's meeting
  // point is removed, since choosing a destination no longer sets one.

  const isTrackingSquadWaypoint = Boolean(
    routeEnd && activeWaypoint && routeEnd.lat === activeWaypoint.lat && routeEnd.lng === activeWaypoint.lng
  );

  // The place card's Rally button. Any member can set the rally point (the server's rule); it is
  // cleared by the Commander, or by the member who set it (canClearWaypoint above).
  const rallyIsHere = (place) => rallyIsAt(activeWaypoint, place);
  const onCardRally = (place) => {
    const action = rallyAction({
      inGroup: hasJoinedSquad && Boolean(squadCode),
      isHere: rallyIsHere(place),
      canClear: canClearWaypoint,
    });
    if (action === 'join-first') notify.info(NOTICES.rally.joinFirst);
    else if (action === 'set') setMeetingPointToConfirm(place);
    else if (action === 'clear') setRallyToClear(place);
    else notify.info(NOTICES.rally.cannotClear);
  };
  // Navigate waits for a fix: a route from a made-up start is worse than none.
  const onCardNavigate = (place) => {
    if (!liveLocation) {
      turnOnLocation();
      notify.info(NOTICES.navigate.waitingForLocation);
      return;
    }
    handleWaypointSelect(place);
  };

  const displayedRouteData =
    (isNavigatingMode && navigationController.activeRoute)
      ? {
        distance: { text: formatDistanceMeters(navigationController.remainingDistanceMeters) },
        duration: { text: formatDurationMinutes(navigationController.remainingTimeMinutes) },
        isRealRoute: navigationController.activeRoute.isRealRoute,
        steps: navigationController.activeRoute.steps,
      }
      : (personalTarget && personalRoute) || (isTrackingSquadWaypoint && walkingRoute) || routeData;

  // --- TACTICAL MAP RENDERING ENGINE ---
  // Memoised on exactly the inputs that can change the map's configuration.
  // google-map-react shallow-compares this prop, so returning a fresh object (or a
  // freshly-built `styles` array) on every render made it call map.setOptions() —
  // a full restyle — on every render, which is what made the map flicker and feel
  // unresponsive to drags while the compass was ticking.
  // "Location is off" after the explainer's Not now, until location is turned on or the card
  // is dismissed.
  const showDeclinedCard = locationDeclined && !locationReady && !declinedCardDismissed;
  const keyboardUp = isMobile && searchFocused;
  // Whose options sheet is open: an id, so it follows their live updates and closes if they go.
  const optionsMember = optionsMemberId
    ? users.find((u) => u.id === optionsMemberId) ??
    (() => {
      const ghost = ghostMembers.find((g) => g.id === optionsMemberId);
      if (!ghost) return null;
      return {
        id: ghost.id,
        name: ghost.name,
        lat: ghost.position?.lat,
        lng: ghost.position?.lng,
        battery: ghost.battery,
        status: 'GHOST',
        hasFix: true,
        phase: ghost.phase,
        elapsedLabel: ghost.elapsedLabel,
      };
    })()
    : null;
  // The group panel's search box, above the members. (Buildings are searched from the top bar.)
  const groupSearch = (
    <label className="relative block">
      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" size={18} aria-hidden="true" />
      <input
        type="search"
        aria-label={GROUP_TABS.searchMembers}
        placeholder={GROUP_TABS.searchMembers}
        className="w-full min-h-11 h-11 rounded-full glass-input pl-11 pr-10 font-ui text-[13px] text-text placeholder:text-text-secondary shadow-sm"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        // The panel steps aside, and back, only once the tap that moved focus has finished:
        // moving it under the finger would send that tap's click to whatever slid under it.
        onFocus={(e) => { const box = e.currentTarget; afterTap(() => document.activeElement === box, true); }}
        onBlur={(e) => { const box = e.currentTarget; afterTap(() => document.activeElement !== box, false); }}
      />
    </label>
  );
  // The members search above.
  const matchesSearch = (name) => (name || '').toLowerCase().includes(searchQuery.trim().toLowerCase());
  // A place matches on its name or any short name students use for it. The top bar's search.
  // Typing in the top bar's search brings the places list up: the panel opens on Buildings at
  // full height, where the results can be read.
  const searchPlaces = (text) => {
    setPlaceQuery(text);
    if (!text.trim()) return;
    setActiveTab('buildings'); setSelectedItem(null);
    if (isMobile) { setMobileView('matrix'); }
  };
  // "You're in" says live only once there is a fix to share (Map batch fixes).
  // Paused says no spot is shared when the pause took none (Map batch fixes, owner's wording).
  const youreInKey = telemetryMode === 'ACTIVE' && !liveLocation ? 'waiting'
    : telemetryMode === 'FROZEN' && !pausedHasSpot ? 'pausedNoSpot'
      : telemetryMode;

  // The roadmap follows the app's theme (light or dark); satellite is photos either way.
  const mapOptions = useMemo(() => ({
    ...(isSatellite ? SATELLITE_MAP_OPTIONS : BASE_MAP_OPTIONS),
    ...(isSatellite ? {} : { styles: mapStylesFor(resolvedTheme) }),
    // Google renders its own clickable POI icons (hospitals, colleges, etc.)
    // straight onto the map tiles. Tapping one pops up Google's native white
    // InfoWindow on top of this app's own custom SYS_NODE panel — two
    // competing overlays stacked with clashing borders. This app already has
    // its own complete building database + marker/panel system, so Google's
    // built-in POI layer is pure UI collision here, not a needed feature.
    clickableIcons: false,
    draggableCursor: (isAdmin && (isRecordingPath || isPlacing)) ? 'crosshair' : 'grab',
  }), [isSatellite, resolvedTheme, isAdmin, isRecordingPath, isPlacing]);
  // google-map-react is given one options function that never changes, so it never calls
  // setOptions itself: it reads it once, when the map is made, creation-only settings included.
  // Later changes reach the live map here, without them.
  const mapOptionsRef = useRef(mapOptions);
  mapOptionsRef.current = mapOptions;
  const googleCreateOptions = useCallback(() => ({ ...GOOGLE_CREATION_OPTIONS, ...mapOptionsRef.current }), []);
  useEffect(() => {
    if (googleMounted && isMapReady) mapRef.current?.setOptions?.(mapOptions);
  }, [mapOptions, googleMounted, isMapReady]);

  // --- MAP CRASHES (components/map/MapErrorBoundary.jsx) ---
  // What happened just before a map crash, for the console line it leaves (console only: no
  // network, no storage). The last five, with the time.
  const mapEventsRef = useRef([]);
  const noteMapEvent = (what) => {
    mapEventsRef.current = [...mapEventsRef.current.slice(-4), `${new Date().toISOString().slice(11, 19)} ${what}`];
  };
  useEffect(() => { noteMapEvent(isSatellite ? 'satellite on' : 'satellite off'); }, [isSatellite]);
  useEffect(() => { noteMapEvent(`tab ${activeTab} / ${mobileView}`); }, [activeTab, mobileView]);
  useEffect(() => { if (incomingSos) noteMapEvent('incoming SOS'); }, [incomingSos]);
  useEffect(() => {
    const onVisibility = () => noteMapEvent(document.visibilityState === 'visible' ? 'back from background' : 'to background');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
  const reportMapCrash = (error, failures) => {
    console.error('[SYS_MAP] map crashed', {
      engine: googleShown ? 'google' : 'leaflet', // the one on screen
      googleMounted,
      // As of the render that crashed (its own change is not in recentEvents yet).
      now: { satellite: isSatellite, tab: activeTab, view: mobileView, sos: Boolean(incomingSos), page: document.visibilityState },
      recentEvents: mapEventsRef.current,
      message: String(error?.message ?? error),
      failures,
    });
  };
  // A second crash tries the other engine once. On satellite with Google (showing, or still
  // loading after the retry): satellite goes to the free map on Esri photos, for the rest of the
  // session. On the free map: it stands down and Google's satellite shows instead, until
  // satellite is turned off again, or Google fails too (then the free map is all there is).
  const [freeMapStoodDown, setFreeMapStoodDown] = useState(false);
  const switchMapEngineAfterCrash = () => {
    if (googleMounted && isSatellite) {
      failMapEngine('crashed');
      return true;
    }
    if (googleUsable) {
      setFreeMapStoodDown(true);
      setIsSatellite(true);
      return true;
    }
    return false;
  };
  useEffect(() => {
    if (!isSatellite || !googleUsable) setFreeMapStoodDown(false);
  }, [isSatellite, googleUsable]);

  // A theme switch shows the Google map only once it has redrawn its tiles in the new style
  // (theme.js registerThemeSettle): under the switch's cover, or veiled in the new theme
  // until then, so the map never shows the old theme under the new one. Satellite photos
  // and the backup map don't restyle that way.
  // The restyle starts when the switch starts, under the cover's fade-in, rather than once the
  // theme is swapped: the tiles then have ~180 ms more to arrive before the cover has to lift.
  // The tiles-loaded wait is made here too, as the event may fire before the swap.
  const preparedTilesRef = useRef(null);
  useEffect(() => registerThemePrepare((theme) => {
    preparedTilesRef.current = null;
    const map = mapRef.current;
    const events = window.google?.maps?.event;
    if (!map || !events || isSatellite || mapEngineFailed) return;
    preparedTilesRef.current = new Promise((resolve) => { events.addListenerOnce(map, 'tilesloaded', () => resolve()); });
    map.setOptions({ styles: mapStylesFor(theme) });
  }), [isSatellite, mapEngineFailed]);

  useEffect(() => registerThemeSettle(() => {
    const map = mapRef.current;
    const events = window.google?.maps?.event;
    if (!map || !events || isSatellite || mapEngineFailed) return null;
    const prepared = preparedTilesRef.current;
    preparedTilesRef.current = null;
    return {
      ready: prepared || new Promise((resolve) => { events.addListenerOnce(map, 'tilesloaded', () => resolve()); }),
      veil: map.getDiv?.() ?? null,
    };
  }), [isSatellite, mapEngineFailed]);

  // Incoming SOS (stays up until acknowledged). Built once here because two branches
  // render it: the map below, and the mandatory-update gate. It used to live only in
  // the map branch, so an SOS arriving while the gate was up was queued but never drawn
  // and its klaxon never sounded — even though the z-order (10002 over the gate's
  // 10000) already said a distress beacon outranks a version bump.
  const sosOverlay = incomingSos && (
    <SosOverlay
      // Keyed by beacon so moving to the next queued SOS (or a re-trigger from the
      // same sender) remounts it: fresh klaxon, vibration and focus for each alert.
      key={incomingSos.id}
      senderName={incomingSos.senderName}
      lat={incomingSos.lat}
      lng={incomingSos.lng}
      ageMs={incomingSos.ageMs}
      receivedAt={incomingSos.receivedAt}
      pendingCount={pendingSosCount}
      position={sosPosition}
      total={sosTotal}
      me={liveLocation}
      heading={heading}
      headingLive={hasHeadingReading}
      onAcknowledge={acknowledgeSos}
    />
  );

  // A [MANDATORY] release pre-empts every branch below — auth, squad join, the map —
  // but not an incoming SOS, which draws over it. Returned before authLoading so a
  // required update still lands on a cold boot that has no network for Firebase, which
  // is exactly when a broken build gets stuck.
  if (appUpdate.mandatory) {
    return (
      <>
        <UpdateModal update={appUpdate} />
        {sosOverlay}
      </>
    );
  }

  // Optional updates: overlays rendered alongside whichever screen is up. Both are `fixed`,
  // so they compose with any branch without restructuring the tree. The JS-only strip is
  // here too: it used to be rendered by the map screen alone, so a phone in the lobby, on
  // sign-in or on the guide never saw a downloaded, verified bundle offered to it - and the
  // lobby is the best moment to restart, with no squad session to interrupt.
  const updateOverlay = (
    <>
      <UpdateModal update={appUpdate} />
      <LiveUpdateToast
        live={liveUpdate}
        aboveTabBar={hasJoinedSquad}
        // On a phone the strip steps aside while a panel occupies its spot: the squad sheet,
        // or a building's card (which now sits at the strip's height, above SOS).
        hidden={hasJoinedSquad && isMobile && (sheetOpen || Boolean(selectedItem && activeTab === 'buildings'))}
      />
      {/* Non-blocking notices (src/utils/notify.js) - what window.alert() used to be. */}
      {/* Under the open group panel on a phone, so a notice never covers or takes the taps
          meant for the Group Lead's buttons there (as the old ping and lost-connection
          banners did, z-[850]); everywhere else, and over AR Scan, on top. */}
      <CommsFeed overArScan={Boolean(arTarget) && arScanReady} coveredBy={hasJoinedSquad && isMobile && sheetOpen ? sheetRef : null} />
    </>
  );

  // --- ANDROID BACK: one ladder for the whole app (hooks/useBackButtonGuard.js runs it) ---
  // Each press does the first of these that applies, top-most first: close an overlay (the
  // guide, Settings, admin tools, a sheet, a confirmation, a dialog), then step back a level
  // (choosing a meeting point, navigation, a place card, a route), then from any other tab or
  // the open group panel back to the map. Only with none of them left does Back reach the
  // "press again to exit" step. AR Scan registers its own handler above this one while it is
  // open. While an SOS is on screen Back does nothing at all (useBackButtonGuard's `blocked`),
  // so an alert can never be dismissed by an accidental Back.
  const backLadderRef = useRef(null);
  backLadderRef.current = () => {
    const steps = [
      [guideOpen, () => setGuideOpen(false)],
      [isSettingsOpen(), () => setSettingsOpen(false)],
      [showAdminSettings, () => setShowAdminSettings(false)],
      [isPlacing || Boolean(draftPlace), cancelAddPlace],
      [Boolean(optionsMemberId), () => setOptionsMemberId(null)],
      [showLeaveConfirm, () => setShowLeaveConfirm(false)],
      [Boolean(meetingPointToConfirm), () => setMeetingPointToConfirm(null)],
      [Boolean(rallyToClear), () => setRallyToClear(null)],
      [showRequestsModal, () => setShowRequestsModal(false)],
      [showActivityLog, () => setShowActivityLog(false)],
      [showBlocked, () => setShowBlocked(false)],
      [showFriendRequests, () => setShowFriendRequests(false)],
      [showTelemetryModal, () => setShowTelemetryModal(false)],
      [Boolean(deniedCode) && !hasJoinedSquad, () => { setSquadMode('join'); setSquadCode(deniedCode); setDeniedCode(null); }],
      [justApproved, () => setJustApproved(false)],
      [isTargetingMode, () => setIsTargetingMode(false)],
      [isNavigatingMode, () => setIsNavigatingMode(false)],
      [Boolean(selectedItem), () => setSelectedItem(null)],
      [Boolean(routeStart || routeData), clearRoute],
      [hasJoinedSquad && sheetOpen, () => setMobileView('grid')],
    ];
    const step = steps.find(([applies]) => applies);
    if (!step) return false;
    step[1]();
    return true;
  };
  useEffect(() => pushBackHandler(() => backLadderRef.current()), []);

  // Everything that sits over the screens before the map (boot, guide, sign-in, the lobby): the
  // update overlays, and an incoming SOS. A tapped SOS notification starts LOCUS cold into one of
  // these, and the alert must be the first thing seen there, not something waiting behind a lobby.
  const beforeMapOverlay = (
    <>
      {updateOverlay}
      {sosOverlay}
    </>
  );

  if (authLoading) return (
    <>
      {beforeMapOverlay}
      <BootScreen />
    </>
  );

  if (!user) {
    if (!hasSeenGuide) {
      return (
        <>
          {beforeMapOverlay}
          <Guide onDone={() => { rememberGuideSeen(); setHasSeenGuide(true); }} />
        </>
      );
    }
    return (
      <>
        {beforeMapOverlay}
        <AuthTerminal
          email={email}
          setEmail={setEmail}
          password={password}
          setPassword={setPassword}
          username={username}
          setUsername={setUsername}
          showPassword={showPassword}
          setShowPassword={setShowPassword}
          executeAuthDirective={executeAuthDirective}
          loginMethod={loginMethod}
          latency={latency}
        />
      </>
    );
  }

  // Signed in to an account with no name (its name failed to save when it was made): asked for
  // before any Group, so nobody joins as a nameless member.
  if (user && !hasJoinedSquad && !user.displayName?.trim()) {
    const saveName = async () => {
      const name = nameDraft.trim();
      if (!name || !auth.currentUser) return;
      setNameState({ saving: true, failed: false });
      try {
        await updateProfile(auth.currentUser, { displayName: name });
        setUser({ ...auth.currentUser, displayName: name });
        setNameState({ saving: false, failed: false });
      } catch {
        setNameState({ saving: false, failed: true });
      }
    };
    return (
      <>
        {beforeMapOverlay}
        <StatusScreen
          testId="name-needed"
          icon={<AlertCircle size={40} />}
          title={NAME_NEEDED.title}
          action={(
            <Button block size="large" disabled={!nameDraft.trim() || nameState.saving} onClick={saveName}>
              {NAME_NEEDED.save}
            </Button>
          )}
        >
          <p>{NAME_NEEDED.body}</p>
          <TextField label={NAME_NEEDED.label} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} autoComplete="name" />
          {nameState.failed && <InlineMessage>{NAME_NEEDED.failed}</InlineMessage>}
        </StatusScreen>
      </>
    );
  }

  if (user && !hasJoinedSquad) {
    // Turned down: say so, and offer another try (the join tab, with the code kept to edit).
    if (deniedCode) {
      return (
        <>
          {beforeMapOverlay}
          <StatusScreen
            testId="not-approved"
            tone="warning"
            icon={<AlertCircle size={40} />}
            title={NOT_APPROVED.title}
            action={(
              <Button
                block
                size="large"
                onClick={() => { setSquadMode('join'); setSquadCode(deniedCode); setDeniedCode(null); setLobbyNotice(null); }}
              >
                {NOT_APPROVED.tryAnother}
              </Button>
            )}
          >
            <p>{NOT_APPROVED.body(deniedCode)}</p>
          </StatusScreen>
        </>
      );
    }

    // Opened again by someone who was in a Group: back to it, or the lobby. Never joined for them.
    if (resumeOffer) {
      return (
        <>
          {beforeMapOverlay}
          <StatusScreen
            testId="resume"
            icon={<Undo2 size={40} />}
            title={RESUME.title}
            action={(
              <div className="flex flex-col gap-3">
                <Button block size="large" onClick={returnToGroup}>{RESUME.returnButton(resumeOffer.code)}</Button>
                <Button block size="large" variant="secondary" onClick={startFresh}>{RESUME.freshButton}</Button>
              </div>
            )}
          >
            <p>{RESUME.body(resumeOffer.code, resumeOffer.role)}</p>
            <p>{RESUME.freshHelp}{backgroundSharing.on ? ` ${RESUME.sharingNote}` : ''}</p>
          </StatusScreen>
        </>
      );
    }

    // The lobby (redesign P3; words in src/copy/access.js): create a group, or join one by
    // its code. Why the server turned a request down (no group under that code, the group
    // ended, the code taken) shows in the card, in amber.
    const joining = squadMode === 'join';
    const lobbyProblemId = 'lobby-problem';
    return (
      <div
        className="min-h-[100dvh] bg-bg text-text font-ui px-5 flex flex-col"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 3rem)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
      >
        {beforeMapOverlay}
        <main className="w-full max-w-md mx-auto flex-1">
          {/* While people nearby can find this person: said, all the while, with a one-tap off. */}
          {nearbyOn && discoverable.on && <div className="mb-4 flex"><DiscoverableIndicator onOff={() => discoverable.setOn(false)} /></div>}
          <p className="text-body text-text-secondary">{LOBBY.hello(firstNameOf(user.displayName))}</p>
          <h1 className="mt-1 text-display">{LOBBY.title}</h1>

          <SegmentedControl
            className="mt-6"
            label={LOBBY.modes}
            value={squadMode}
            onChange={(mode) => {
              if (mode === squadMode) return;
              setSquadMode(mode);
              setSquadCode(mode === 'create' ? generateRandomSquadCode() : '');
              setLobbyNotice(null);
            }}
            options={[
              { value: 'create', label: LOBBY.createTab },
              { value: 'join', label: LOBBY.joinTab },
            ]}
          />

          <Card className="mt-5">
            {joining ? (
              <>
                <p className="mb-3 text-secondary font-semibold text-text-secondary">{LOBBY.joinCode}</p>
                <CodeInput
                  value={squadCode}
                  onChange={(code) => { setSquadCode(code); setLobbyNotice(null); }}
                  onSubmit={handleJoinSquad}
                  problem={Boolean(lobbyNotice)}
                  describedBy={lobbyNotice ? lobbyProblemId : undefined}
                />
                {lobbyNotice && (
                  <p id={lobbyProblemId} role="alert" className="mt-4 flex items-start gap-2 text-body text-text">
                    <AlertCircle size={20} className="shrink-0 mt-0.5 text-warning" aria-hidden="true" />
                    {lobbyNotice}
                  </p>
                )}
                <p className="mt-4 text-secondary text-text-secondary">{LOBBY.joinHelp}</p>
              </>
            ) : (
              <>
                <p className="mb-3 text-secondary font-semibold text-text-secondary">{LOBBY.yourCode}</p>
                {lobbyNotice && (
                  <InlineMessage tone={lobbyNotice === LOBBY.codeTaken ? 'info' : 'warning'} className="mb-4">{lobbyNotice}</InlineMessage>
                )}
                <CodeTiles code={squadCode} onNewCode={() => { setSquadCode(generateRandomSquadCode()); setLobbyNotice(null); }} />
                <p className="mt-4 text-secondary text-text-secondary">{LOBBY.createHelp}</p>
              </>
            )}
          </Card>
          {/* Nearby Join (Stage 6): start a group with people close by, and let them find you. */}
          {nearbyOn && !joining && (
            <div className="mt-4 flex flex-col gap-2">
              <NearbyButton label={NEARBY.startButton} onClick={startNearbyGroup} />
              <p className="px-1 text-secondary text-text-secondary">{NEARBY.startHelp}</p>
            </div>
          )}
          {nearbyOn && <DiscoverableToggle on={discoverable.on} starting={discoverable.starting} onChange={discoverable.setOn} />}
          {nearbyOn && <InvitePrompt invite={discoverable.invite} onRespond={discoverable.respond} />}
        </main>

        <div className="w-full max-w-md mx-auto mt-6">
          <Button block size="large" onClick={handleJoinSquad} disabled={!squadCode.trim()}>
            {joining ? LOBBY.joinButton : LOBBY.createButton}
          </Button>
          {/* Settings opens only from the map, so the lobby has its own way to sign out. */}
          <Button variant="plain" onClick={handleLogout} block className="mt-2">
            {LOBBY.signOut}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-bg flex overflow-hidden text-text font-inter selection:bg-accent-soft bg-dots">

      {/* Top bar and sharing chip (components/map/TopBar.jsx). On a phone it goes, tap area and
          all, while Buildings or Group is open (each has its own search box, so there were two at
          once), and comes back when it closes: it fades out as the panel rises over it and back
          in as the panel is pulled down (panelChrome, the panel's own position, so it never pops
          and nothing re-renders while it moves), and it is inert while the panel is open. Not
          while someone is typing in it: typing there is what opens Buildings. */}
      {!isNavigatingMode && (
        <TopBar
          isSatellite={isSatellite}
          query={placeQuery}
          onQuery={hasJoinedSquad ? searchPlaces : undefined}
          // With the keyboard up the panel's header steps aside, so the results show above it.
          onSearchFocus={(focused) => { setSearchFocused(focused); setTopSearchFocused(focused); }}
          // Always a value on a phone: a style framer stops being given is left where it was.
          fade={isMobile ? (topSearchFocused ? topBarShown : panelChrome) : undefined}
          inert={isMobile && sheetOpen && !topSearchFocused}
        />
      )}

      {/* Buildings and Group on a phone: a panel that slides up from behind the tab bar over a
          lightly dimmed map (tap the dim to close), at most PANEL_MAX_HEIGHT_RATIO of the screen
          and never under the status bar; a sidebar on desktop. It stands over the top bar and the
          meeting point button while it moves (z 1060 > 1050), under the tab bar and its Emergency
          button (1100). While the top bar's search has the keyboard up it keeps its old place,
          under that bar (z 900, from just below it), so the search results show above it. */}
      {/* Closed on a phone, the page is not drawn at all (display: none) once it has slid away,
          whichever way the tab changed: the tab bar, Back, an SOS, a member's Navigate. It used
          to be only `invisible`, still laid out and composited, and its two blurred parts with
          `transition: all` (the Group Lead chip and the members search) were left floating over
          the map. */}
      {!isNavigatingMode && isMobile && panelShown && !topSearchFocused && (
        <motion.div
          data-testid="panel-scrim"
          aria-hidden="true"
          className={`fixed inset-0 z-[1055] bg-backdrop ${sheetOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
          style={{ opacity: panelScrim }}
          onClick={() => setMobileView('grid')}
        />
      )}
      {!isNavigatingMode && (
        <motion.div
          data-testid="section-page"
          data-section={activeTab}
          drag={false}
          ref={sheetRef}
          className={`${isMobile
              ? `fixed inset-x-0 ${topSearchFocused ? 'z-[900]' : 'z-[1060] rounded-t-sheet shadow-[var(--shadow-2)]'} overflow-hidden flex-col bg-surface text-text ${panelShown ? 'flex pointer-events-auto' : 'hidden pointer-events-none'
              }`
              : 'hidden md:flex w-84 glass-floating text-text rounded-3xl fixed z-[900] flex-col pointer-events-auto top-20 left-6 bottom-6 h-auto'
            }`}
          // Laid out at its open height, always; only transform (y) and opacity move.
          style={isMobile ? {
            bottom: 'var(--tab-bar-height)',
            ...(topSearchFocused ? { top: BELOW_TOP_BAR } : { height: PANEL_HEIGHT }),
            y: panelY,
            opacity: panelOpacity,
          } : undefined}
        >
          {/* The grab bar: drag it, or the header under it, to move the panel. */}
          {isMobile && (
            <div data-testid="panel-handle" className="shrink-0 flex justify-center pt-2.5 pb-0.5 cursor-grab" data-no-ping aria-hidden="true">
              <span className="w-10 h-1 rounded-full bg-border-control" />
            </div>
          )}
          <header className={`section-page-header shrink-0 px-5 ${isMobile ? 'pt-1.5 pb-3' : 'py-4'} flex items-center justify-between`}>
            <h1 className="text-xl font-semibold">{activeTab === 'buildings' ? 'Buildings' : GROUP_HEADER.title}</h1>
            {isMobile && <button type="button" onClick={() => setMobileView('grid')} className="section-close" aria-label="Back to map"><X size={20} /></button>}
          </header>
          {activeTab === 'users' && <GroupHeader isLead={squadRole === 'OWNER'} code={squadCode} />}
          {/* List Content */}
          {/* The page stays fixed while its list scrolls above the bottom tabs. */}
          <div
            data-testid="group-panel-list"
            ref={panelListRef}
            className={`sheet-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:pb-4 custom-scrollbar ${activeTab === 'buildings' ? 'space-y-3' : 'space-y-1'}`}
            style={isMobile ? { paddingBottom: 24 } : undefined}
          >
            {!isMobile && <SegmentedControl
              label={GROUP_TABS.label}
              value={activeTab === 'buildings' ? 'buildings' : 'users'}
              onChange={(tab) => {
                setActiveTab(tab); setSelectedItem(null);
                if (isMobile) setMobileView(tab === 'buildings' ? 'matrix' : 'squad');
              }}
              options={[
                { value: 'users', label: GROUP_TABS.members },
                { value: 'buildings', label: GROUP_TABS.buildings },
              ]}
            />}
            {/* Buildings: no search box here; it is the search icon beside LOCUS in the top bar.
              (Members: it sits above the members list, under the controls, so a Group Lead's
              tools come higher at half height.) */}

            {/* The Group Lead's tools come first, before Your location (the design has them after):
              at half height on a 360 px phone they would otherwise sit under the Emergency button,
              which stays above the panel. */}
            {activeTab === 'users' && canModerate && !keyboardUp && (
              <LeadTools
                moderatorOnly={myRole !== 'admin'}
                onActivityLog={openActivityLog}
                onBlocked={isOwnAdmin ? openBlocked : undefined}
                requests={pendingRequests.length}
                leaveRequests={leave.requests.length}
                onRequests={() => setShowRequestsModal(true)}
                refresh={telemetrySync}
                onRefresh={requestTelemetrySync}
                choosing={isTargetingMode}
                onMeetingPoint={() => {
                  const choosing = !isTargetingMode;
                  setIsTargetingMode(choosing);
                  // On a phone the open panel covers the map the spot is chosen on.
                  if (choosing && isMobile) setMobileView('grid');
                }}
                hasMeetingPoint={Boolean(activeWaypoint)}
                onRemoveMeetingPoint={() => socket.emit('clear-waypoint', squadCode)}
                // The Emergency switch and cooldown are the Group's own Commander's alone (the
                // server's canChangeSettings): a moderator or a stand-in was shown them, then refused.
                sos={isOwnAdmin && groupSettings?.roomCode === squadCode && Array.isArray(groupSettings.sosCooldownPresetsMs) ? {
                  enabled: groupSettings.sosEnabled !== false,
                  cooldownMs: groupSettings.sosCooldownMs,
                  presetsMs: groupSettings.sosCooldownPresetsMs,
                  onEnabled: (on) => changeGroupSettings({ sosEnabled: on }),
                  onCooldown: (ms) => changeGroupSettings({ sosCooldownMs: ms }),
                } : undefined}
              />
            )}
            {/* Nearby Join (Stage 6): the Group Lead and moderators look for people close by. */}
            {activeTab === 'users' && canModerate && nearbyOn && !keyboardUp && (
              <div className="pt-1"><NearbyButton onClick={openNearby} /></div>
            )}
            {/* Your location: Live, Paused or Hidden (components/group/SharingControl.jsx). */}
            {activeTab === 'users' && (
              <SharingControl
                mode={telemetryMode}
                onChange={pickSharingMode}
                timed={timed.active ? { ...timed, onPick: pickSharingMode } : null}
                waiting={!liveLocation}
                pausedNoSpot={!pausedHasSpot}
                polling={sysConfig.polling}
              />
            )}
            {/* The members list's heading and its states (components/group/MembersHeading.jsx). */}
            {activeTab === 'users' && (
              <MembersHeading count={users.filter(u => !blockedUserIds.includes(u.id)).length + ghostMembers.length + 1} updatedAt={rosterAt} />
            )}
            {/* Friend requests waiting for this person, above the members (FriendRequests.jsx). */}
            {activeTab === 'users' && friends.incoming.length > 0 && (
              <Button variant="secondary" block onClick={() => setShowFriendRequests(true)}>
                {FRIENDS.requestsButton(friends.incoming.length)}
              </Button>
            )}
            {activeTab === 'users' && groupSearch}
            {activeTab === 'users' && rosterAt === null && <MembersLoading />}
            {activeTab === 'users' && rosterAt !== null && !users.some(u => !blockedUserIds.includes(u.id)) && ghostMembers.length === 0 && (
              <MembersEmpty code={squadCode} isLead={squadRole === 'OWNER'} />
            )}
            {activeTab === 'users' && searchQuery.trim() && !users.some(u => !blockedUserIds.includes(u.id) && matchesSearch(u.name)) && !ghostMembers.some(g => matchesSearch(g.name)) && (users.length > 0 || ghostMembers.length > 0) && (
              <p className="py-3 font-ui text-secondary text-text-secondary" data-testid="members-no-match">{GROUP_MEMBERS_LIST.noMatch(searchQuery.trim())}</p>
            )}
            {activeTab === 'buildings' && (!isMobile || panelShown) && <BuildingDirectory
              places={campusPlaces} query={placeQuery} onSearch={setPlaceQuery} me={liveLocation}
              onOpen={openDirectoryBuilding} onNavigate={navigateDirectoryBuilding}
              onArScan={scanDirectoryBuilding}
            />}
            {/* Mounted with Members, so rows already there when the page opens are simply there
                (initial={false}); only someone joining or leaving while it is open fades. It
                used to stay mounted across Buildings, and every row faded in after the page had
                appeared. */}
            {activeTab === 'users' && (
            <AnimatePresence mode="popLayout" initial={false}>
              {(
                // A flat array, not a <> fragment. AnimatePresence mode="popLayout" wraps
                // each direct child in a ref-bearing element to measure it, and a Fragment
                // cannot take a ref — React logged "Invalid prop `ref` supplied to
                // React.Fragment" for every row on every re-render (485 in one session).
                // An array of keyed children is what AnimatePresence wants anyway.
                [
                  /* Persistent per-row ghost badge — independent of the transient
                      top-of-screen banner, so anyone opening the Squad panel later
                     still sees who's dark, not just whoever was looking when it fired. */
                  ...ghostMembers.filter(g => matchesSearch(g.name)).map(ghost => (
                    <motion.div
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={`ghost-row-${ghost.id}`}
                      data-testid="lost-member-row"
                      onClick={() => {
                        focusMember(ghost, ghost.position);
                        setOptionsMemberId(ghost.id);
                      }}
                      className="flex items-center gap-3 p-3 rounded-2xl glass-panel font-ui text-text cursor-pointer hover:bg-surface/90 transition-all duration-150"
                    >
                      <Avatar name={ghost.name || '?'} dashed className="opacity-70" />
                      <div className="flex-1 min-w-0">
                        <h4 className="text-heading truncate text-text-secondary">{ghost.name}</h4>
                        <p className="mt-0.5 text-secondary text-text-secondary">
                          {ghost.phase === 'expired' ? GROUP_MEMBERS.lastSeen(ghost.elapsedLabel) : GROUP_MEMBERS.lostConnection(ghost.elapsedLabel)}
                        </p>
                      </div>
                      <WifiOff size={20} className="text-text-secondary shrink-0" aria-hidden="true" />
                    </motion.div>
                  )),
                  // Nearest first (by straight-line distance from this phone); members with no
                  // fix yet go last. See SquadMemberCard for the dial and freshness line.
                  ...sortByDistance(users.filter(u => !blockedUserIds.includes(u.id) && matchesSearch(u.name)), liveLocation).map(user => (
                    <motion.div
                      layout
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      key={user.id}
                    >
                      <SquadMemberCard
                        member={user}
                        me={liveLocation}
                        heading={heading}
                        headingLive={hasHeadingReading}
                        onOptions={(m) => setOptionsMemberId(m.id)}
                        onFocus={focusMember}
                        isFriend={Boolean(user.uid) && friends.friends.has(user.uid)}
                      />
                    </motion.div>
                  )),
                ]
              )}
            </AnimatePresence>
            )}
            {activeTab === 'users' && (leave.mine
              ? <LeaveRequestWaiting deadline={leave.mine.deadline} offset={leave.offset} pending={leave.pending} onCancel={leave.cancel} />
              : <LeaveGroupButton request={leaveIsRequest} onClick={() => setShowLeaveConfirm(true)} />)}
            {/* The panel rests lower than full by this much: room to scroll the last rows up into
              view at half. */}

          </div>
        </motion.div>
      )}

      {/* --- WAITING FOR APPROVAL, AND "YOU'RE IN" (redesign P3) --- */}
      {/* Full screens over the map and its tab bar, under the Emergency button (see
          StatusScreen). Waiting used to be a dark overlay with the tab bar still on top. */}
      {hasJoinedSquad && accessStatus === 'returning' && (
        <StatusScreen
          testId="returning"
          icon={<Loader2 size={40} className="animate-spin motion-reduce:animate-none" />}
          title={RESUME.returningTitle}
          emergencyNote={WAITING.emergency}
          action={(
            <Button variant="secondary" block size="large" onClick={startFresh}>{RESUME.freshButton}</Button>
          )}
        >
          <p>{RESUME.returningBody(squadCode)}</p>
        </StatusScreen>
      )}
      {hasJoinedSquad && accessStatus !== 'granted' && accessStatus !== 'returning' && (
        <StatusScreen
          testId="waiting"
          icon={<Loader2 size={40} className="animate-spin motion-reduce:animate-none" />}
          title={WAITING.title}
          emergencyNote={WAITING.emergency}
          action={(
            <Button
              variant="secondary"
              block
              size="large"
              onClick={() => {
                // Tell the server too. It used to go on holding the request, and a Commander
                // who tapped GRANT later pulled this user into their squad, wherever they had
                // gone since (see resolve-access in backend/server.js).
                socket.emit('cancel-join', { roomCode: squadCode.trim().toUpperCase() });
                // The whole Group session goes, the code staying in the box. Only two flags used
                // to: the Group cancelled was offered as "Return to" on the next launch, and
                // what this phone had of it (a reconnect lands here too) carried into the next.
                endSquadSession(squadCode);
              }}
            >
              {WAITING.cancel}
            </Button>
          )}
        >
          <p>{WAITING.body(squadCode)}</p>
        </StatusScreen>
      )}
      {justApproved && accessStatus === 'granted' && (
        <StatusScreen
          testId="youre-in"
          tone="success"
          icon={<Check size={40} />}
          title={YOURE_IN.title}
          action={<Button block size="large" onClick={() => setJustApproved(false)}>{YOURE_IN.openMap}</Button>}
        >
          {/* Says what is actually happening to their location: the mode is kept from their
              last group, so this isn't always "live", and live with no fix yet shares nothing. */}
          <p>{YOURE_IN.body[youreInKey]}</p>
          <span className="inline-flex items-center gap-2 min-h-10 px-4 rounded-full bg-surface border border-border shadow-[var(--shadow-1)] text-label text-text">
            <span
              aria-hidden="true"
              className={`w-2.5 h-2.5 rounded-full ${youreInKey === 'waiting' ? 'bg-border-control' : telemetryMode === 'ACTIVE' ? 'bg-success' : telemetryMode === 'FROZEN' ? 'bg-warning' : 'border border-dashed border-border-control'}`}
            />
            {YOURE_IN.chip[youreInKey]}
          </span>
        </StatusScreen>
      )}
      {/* ---  TACTICAL GEOFENCE HUD --- */}
      {/* The stack under the top bar (redesign Map batch, pieces 1, 6 and 7): the sharing chip,
          or a banner in its place (choosing a meeting point, the location problem), then your
          route. One column, so none of them lands on another. On a phone it sits under the
          open group panel (z-[850] < its 1060) and lets taps through except on its own buttons:
          the location banner used to cover the Group Lead's buttons there.
          From md up the Buildings / Group sidebar stands at the left (left-6 w-84: its right edge
          is 22.5 rem in), so the column is centred only where that leaves it clear: it starts at
          least 24 rem in (the sidebar and a 1.5 rem gap) and is never wider than what is left
          before the map controls on the right (5 rem). It used to be centred whatever the width,
          and below about 1170 px (a phone turned sideways, a small tablet) the sharing chip sat
          on the sidebar's title. While navigating there is no sidebar, and it stays centred. */}
      <div
        data-testid="map-top-stack"
        className={`absolute inset-x-3 z-[850] md:z-[1000] md:right-auto ${isNavigatingMode
          ? 'md:left-1/2 md:w-[32rem] md:-translate-x-1/2'
          : 'md:left-[max(24rem,calc(50%_-_14rem))] md:w-[min(28rem,calc(100vw_-_29rem))]'
          } pointer-events-none flex flex-col gap-2`}
        style={isNavigatingMode ? { top: 'calc(env(safe-area-inset-top, 0px) + 0.75rem)' } : { top: BELOW_TOP_BAR }}
      >
        {/* Always mounted, only hidden while a banner stands in its place: coming and going with
            every location hiccup made it open afresh each time (components/map/TopBar.jsx). */}
        <SharingChip
          mode={telemetryMode}
          waiting={!liveLocation}
          pausedNoSpot={!pausedHasSpot}
          // Timed (Stage 4): while Paused or Hidden it stays up over the banners too, so nobody is
          // unsure whether they are being shared. Not while navigating: the route takes the top.
          hidden={isNavigatingMode || ((!TIMED_PRIVACY_ENABLED || telemetryMode === 'ACTIVE') && ((isTargetingMode && isMobile) || Boolean(locationError) || showDeclinedCard))}
        />
        <AnimatePresence initial={false}>
          {/* Choosing a meeting point (a phone's meeting point button). */}
          {isTargetingMode && (
            <motion.div key="choosing-meeting-point" className="md:hidden" {...fade()}>
              <MeetingPointBanner onCancel={() => setIsTargetingMode(false)} />
            </motion.div>
          )}
          {/* Persistent (not auto-dismissing): the problem doesn't go away on its own, so this
              stays until a real fix clears it or it is dismissed. Without it, someone with
              location refused just sees no marker anywhere, with no word of why. */}
          {locationError && (
            <motion.div key="location-problem" {...fade()}>
              <LocationProblemCard
                kind={locationError}
                onDismiss={() => setLocationError(null)}
                onTurnOn={locationError === 'denied' ? turnOnLocation : null}
              />
            </motion.div>
          )}
          {/* Location left off at the explainer (Not now). */}
          {!locationError && showDeclinedCard && (
            <motion.div key="location-declined" {...fade()}>
              <LocationProblemCard kind="denied" onDismiss={() => setDeclinedCardDismissed(true)} onTurnOn={turnOnLocation} />
            </motion.div>
          )}
          {isNavigatingMode && activeNavTarget ? (
            <motion.div key="turn-instruction-card" className="pointer-events-auto w-full" {...fade()}>
              <TurnInstructionCard
                // The next move with the distance to it, then the one after (useNavigationController).
                currentStep={navigationController.upcomingStep}
                nextStep={navigationController.stepAfter}
                distanceToNextMeters={navigationController.distanceToNextStepMeters}
                isRerouting={navigationController.isRerouting}
                rerouteError={navigationController.rerouteError}
                onRetryReroute={navigationController.retryReroute}
                onEnd={() => {
                  setIsNavigatingMode(false);
                  clearRoute();
                }}
                destinationName={activeNavTarget.name}
                remainingMeters={navigationController.remainingDistanceMeters}
                remainingMinutes={navigationController.remainingTimeMinutes}
              />
            </motion.div>
          ) : (routeStart || routeData) ? (
            <motion.div key="route-card" className="pointer-events-auto" {...fade()}>
              <RouteCard
                start={routeStart}
                end={routeEnd}
                data={displayedRouteData}
                onEnd={clearRoute}
                onStartNavigation={() => {
                  if (!locationReady) {
                    turnOnLocation();
                  }
                  setIsNavigatingMode(true);
                  if (routeEnd) {
                    handleFocus(routeStart?.name === 'MY_LOCATION' && liveLocation ? liveLocation : routeEnd, null);
                  }
                }}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      {/* "Finding your location…" while the first fix is on its way. */}
      {locationReady && !liveLocation && !locationError && <FindingLocation />}

      {/* The location explainer, once you are on the map, until location is allowed. */}
      <LocationExplainer
        open={permissionChecked && !locationReady && !locationDeclined && !justApproved}
        onContinue={() => setLocationExplained(true)}
        onNotNow={() => setLocationDeclined(true)}
      />
      {/* FULLSCREEN MAP */}
      <div className="absolute inset-0 z-0 bg-[var(--color-map-land)]">
        {/* A map crash stays in here: the bar, SOS and the sheets above keep working. A retry
            starts a fresh Google map, so it waits for that one to load before showing it. */}
        <MapErrorBoundary
          onCrash={reportMapCrash}
          onSwitchEngine={switchMapEngineAfterCrash}
          onRemount={() => setIsMapReady(false)}
        >
        {/* The free map is always mounted and is the normal map (unless it stood down after
            crashing twice). Google, once asked for by a satellite tap, stays mounted for the
            session and is only hidden and shown. */}
        {!freeMapStoodDown && (
        <div
          className="absolute inset-0"
          style={{ visibility: googleShown ? 'hidden' : 'visible' }}
          aria-hidden={googleShown}
          data-testid="free-map-layer"
        >
          <Suspense
            fallback={
              <div className="w-full h-full flex items-center justify-center font-dot text-xs uppercase tracking-widest text-zinc-500">
                LOADING_FALLBACK_GRID...
              </div>
            }
          >
            <TacticalLeafletMap
              center={mapProps.center}
              zoom={mapProps.zoom}
              onZoomChange={setCurrentZoom}
              onMapClick={handleMapClick}
              onFocus={handleFocus}
              onMapInstance={(map) => { leafletMapRef.current = map; }}
              driverActive={!googleShown}
              onUserInteraction={() => {
                if (isNavigatingMode) navigationController.handleUserMapInteraction();
              }}
              liveLocation={showSelfMarker ? selfMarkerAt : null}
              liveIndoor={selfIndoor}
              indoorView={indoorView}
              liveIsNavigating={isNavigating || isNavigatingMode}
              liveHeading={liveHeading}
              currentZoom={currentZoom}
              currentRoadName={isNavigatingMode ? navigationController.currentStep?.instruction : null}
              routeSteps={isNavigatingMode ? navigationController.activeRoute?.steps : null}
              users={users}
              blockedUserIds={blockedUserIds}
              ghostMembers={ghostMembers}
              activeTab={activeTab}
              showBuildings={buildingDotsShown}
              places={campusPlaces}
              draftPlace={isAdmin ? draftPlace : null}
              activeWaypoint={activeWaypoint}
              walkingRoute={drawnRoute}
              canClearWaypoint={canClearWaypoint}
              highlightBuildingId={(activeTab === 'buildings' && selectedItem?.id) || routeEnd?.id || null}
              onSelectMember={setOptionsMemberId}
              onClearWaypoint={() => socket.emit('clear-waypoint', squadCode)}
              onArTrack={setArTarget}
              isSatellite={isSatellite && !googleUsable}
              routeColor={routeColor}
              casingColor={casingColor}
              memberDistance={memberDistance}
              ghostFocusItem={ghostFocusItem}
              focusedMemberId={focusedMemberId}
            />
          </Suspense>
        </div>
        )}
        {googleMounted && (
        <div
          className="absolute inset-0"
          style={{ visibility: googleShown ? 'visible' : 'hidden', pointerEvents: googleShown ? 'auto' : 'none' }}
          aria-hidden={!googleShown}
          data-testid="google-map-layer"
        >
          <GoogleMapReact
            bootstrapURLKeys={{ key: GOOGLE_MAPS_API_KEY }}
            center={mapProps.center}
            options={googleCreateOptions}

            onClick={handleMapClick}

            zoom={mapProps.zoom}
            onChange={({ zoom }) => setCurrentZoom(zoom)}

            yesIWantToUseGoogleMapApiInternals
            onGoogleApiLoaded={({ map }) => {
              mapRef.current = map;
              map.setTilt(0);
              // Registered as the live camera driver only while Google is the visible map
              // (the effect on googleShown); the free map owns it the rest of the time.
              googleDriverRef.current = {
                element: map.getDiv?.(),
                getView: () => ({ lat: map.getCenter().lat(), lng: map.getCenter().lng(), zoom: map.getZoom() }),
                // Fractional zoom only exists on vector maps (moveCamera); raster maps take whole levels.
                setView: ({ lat, lng, zoom }) => {
                  if (typeof map.moveCamera === 'function') map.moveCamera({ center: { lat, lng }, zoom });
                  else { map.setCenter({ lat, lng }); map.setZoom(Math.round(zoom)); }
                },
              };

              // Listen for user manual drag/zoom to disable automatic camera follow
              map.addListener('dragstart', () => userInteractionHandlerRef.current());
              map.addListener('drag', () => userInteractionHandlerRef.current());
              const div = map.getDiv?.();
              if (div) {
                div.addEventListener('touchstart', () => userInteractionHandlerRef.current(), { passive: true });
                div.addEventListener('mousedown', () => userInteractionHandlerRef.current(), { passive: true });
              }

              //  GREEN LIGHT: Map canvas is live — safe to draw saved zones now
              setIsMapReady(true);
            }}
          >
            {showSelfMarker && (
              <div
                key="live-user"
                lat={selfMarkerAt.lat}
                lng={selfMarkerAt.lng}
                onClick={() => handleFocus(selfMarkerAt, null)}
                style={{ cursor: 'pointer' }}
              >
                {selfIndoor && <ConfidenceHalo confidence={selfIndoor.confidence} color="#10B981" />}
                <LiveLocationMarker
                  map={mapRef.current}
                  zoom={currentZoom}
                  isNavigating={isNavigating || isNavigatingMode}
                  heading={liveHeading}
                  accuracy={liveAccuracy}
                />
              </div>
            )}
            {/* Buildings render as a single red dot marker each, not a traced outline —
              even for the subset with a verified OSM footprint, the polygon shape only
              ever matches the roof as seen from directly overhead. Real-world imagery
              here is captured off-nadir (at an angle), which displaces the visible roof
              from the ground footprint OSM actually traces, so the outline reads as
              "wrong" even when the underlying data is correct. A dot has no such
              failure mode. (TacticalLeafletMap.jsx renders the same way.) */}
            {buildingDotsShown && campusPlaces.map(b => (
              <div
                key={`building-${b.id}`}
                lat={b.lat}
                lng={b.lng}
                onClick={() => handleFocus({ lat: b.lat, lng: b.lng }, b)}
                style={{ cursor: 'pointer' }}
              >
                <BuildingMarker highlighted={(activeTab === 'buildings' && selectedItem?.id === b.id) || routeEnd?.id === b.id} />
              </div>
            ))}
            {/* Add Place: the spot the admin just chose, until it is saved or cancelled. */}
            {isAdmin && draftPlace && (
              <div lat={draftPlace.lat} lng={draftPlace.lng}>
                <BuildingMarker highlighted />
              </div>
            )}
            {activeWaypoint && (
              <WaypointMarker
                lat={activeWaypoint.lat}
                lng={activeWaypoint.lng}
                name={activeWaypoint.name} description={activeWaypoint.description}
                onClick={() => handleFocus(activeWaypoint, null)}
                canClear={canClearWaypoint}
                onClear={() => socket.emit('clear-waypoint', squadCode)}
                onTrack={() => setArTarget({ lat: activeWaypoint.lat, lng: activeWaypoint.lng, name: activeWaypoint.name })}
              />
            )}
            {/* Same set the squad roster panel shows, minus the members who have no fix to
              plot yet — those stay listed there rather than disappearing from the app
              entirely. Nothing else narrows it: this and the roster panel render the same
              set, deliberately, so the two views cannot drift apart again.

              Deliberately NOT gated on activeTab either — squad members' live positions are
              core tactical data, not something that should vanish just because the sidebar
              happens to be showing the buildings list (which defaults to being the active
              tab on load, so this used to hide every squad member until you flipped to the
              SQUAD tab and back). */}
            {users.filter(u => !blockedUserIds.includes(u.id) && u.status !== 'GHOST' && u.hasFix).map(u => (
              <div
                key={u.id}
                lat={u.lat}
                lng={u.lng}
                onClick={(e) => {
                  e?.stopPropagation?.();
                  handleFocus({ lat: u.lat, lng: u.lng }, null);
                  setOptionsMemberId(u.id);
                }}
                style={{
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                  zIndex: u.id === focusedMemberId ? 46 : 45,
                  animation: 'locus-member-fade-in 0.6s ease',
                  // Stage 7: on another floor of the building you're viewing - dimmed, never hidden.
                  ...(SHOW_INDOOR_POSITION_TO_SQUAD && isOnOtherFloor(u, indoorView) ? { opacity: 0.35 } : {}),
                }}
              >
                <MemberMarker
                  name={u.name}
                  paused={u.status === 'FROZEN'}
                  isNavigating={Boolean(activeWaypoint) || (u.speed / 3.6) > NAVIGATING_SPEED_MPS}
                  heading={u.heading}
                  distance={memberDistance(u)}
                  highlighted={u.id === focusedMemberId}
                  lastSeen={u.lastSeen}
                />
                {SHOW_INDOOR_POSITION_TO_SQUAD && memberFloorTag(u) && <FloorTag text={memberFloorTag(u)} color="#EF4444" />}
              </div>
            ))}

            {/* Ghost markers always render — no activeTab gate so they show on any tab.
              Position is ghost.position (live-projected, capped, then frozen at
              lastKnownLocation once expired), not a one-shot frozen guess. */}
            {ghostMembers.map(ghost => (
              <div
                key={`ghost-${ghost.id}`}
                lat={ghost.position.lat}
                lng={ghost.position.lng}
                onClick={(e) => {
                  e?.stopPropagation?.();
                  handleFocus(ghost.position, ghostFocusItem(ghost));
                  setOptionsMemberId(ghost.id);
                }}
                style={{
                  cursor: 'pointer',
                  pointerEvents: 'auto',
                  zIndex: 44,
                  opacity: ghost.fading ? 0 : 1,
                  transition: `opacity ${GHOST_FADE_MS}ms ease`
                }}
              >
                <GhostMemberMarker name={ghost.name} phase={ghost.phase} elapsedLabel={ghost.elapsedLabel} highlighted={ghost.id === focusedMemberId} />
              </div>
            ))}


            {/* ... Your existing users.filter map loop stays exactly the same below this ... */}
          </GoogleMapReact>
        </div>
        )}
        </MapErrorBoundary>
        {/* PHASE 3: Satellite toggle pill removed — function reassigned to Bottom HUD GRID button */}
      </div>

      {/* The bar on the map while the owner records a path (components/admin/AdminTools.jsx). */}
      {isAdmin && isRecordingPath && (
        <RecordingBar points={recordedCoords.length} onPublish={publishRecordedRoute} onAbort={abortRecording} />
      )}

      {/* Map Interactive Layers */}
      {/* WiFi Arc Stage 7: floor picker, in whatever building you're in. */}
      {WIFI_POSITIONING_ENABLED && indoorView && <FloorPicker view={indoorView} />}
      {/* Owner-only field-test readout: every scan cycle's numbers, for judging the estimates. */}
      {WIFI_POSITIONING_ENABLED && isAdmin && <WifiReadout lastCycle={lastCycle} active={wifiActive} />}

      {/* Right-hand map controls (components/map/MapControls.jsx) */}
      <MapControls
        onCampus={() => handleFocus(SRM_KTR_COORDS, null)}
        onLocate={selfMarkerAt ? () => {
          if (isNavigatingMode) {
            // Re-center while navigating
            navigationController.handleRecenter();
            if (liveLocation) {
              setMapProps((prev) => ({ ...prev, center: { lat: liveLocation.lat, lng: liveLocation.lng }, zoom: 19 }));
            }
          } else {
            handleFocus(selfMarkerAt, null);
          }
        } : null}
        isSatellite={isSatellite}
        onToggleSatellite={() => setIsSatellite(!isSatellite)}
        onScan={() => {
          const scanNode = users.find(u => u.hasFix);
          setArTarget(scanNode ? arTargetForMember(scanNode) : { ...SRM_KTR_COORDS, name: 'SRM_HQ' });
        }}
        onSettings={() => setSettingsOpen(true)}
        autoFollow={navigationController.autoFollow}
        onToggleAutoFollow={isNavigatingMode ? navigationController.toggleAutoFollow : null}
      />

      {/* The place card (components/PlaceCard.jsx). On a phone it sits above the floating SOS
          button (80 px tall, 80 px up, plus the safe area): it used to start at 96 px, so SOS -
          drawn on top - covered the card's first button. 11rem clears it with a gap. */}
      <AnimatePresence>
        {selectedItem && activeTab === 'buildings' && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={reduceMotion ? { duration: 0.15 } : { type: 'spring', stiffness: 400, damping: 34, mass: 0.85 }}
            data-testid="location-card"
            className="absolute inset-x-3 bottom-[calc(11rem+env(safe-area-inset-bottom))] md:inset-x-auto md:bottom-6 md:right-6 z-[600] md:w-96 max-h-[60vh] md:max-h-[80vh] overflow-y-auto rounded-card pointer-events-auto"
          >
            <PlaceCard
              // A new place is a new card: its photo starts at the first. One card used to keep the
              // last place's photo, so the next could read "3/2".
              key={selectedItem?.id ?? selectedItem?.name}
              place={selectedItem}
              onClose={() => setSelectedItem(null)}
              onNavigate={() => onCardNavigate(selectedItem)}
              onArScan={() => setArTarget({ lat: selectedItem.lat, lng: selectedItem.lng, name: selectedItem.name, placeId: selectedItem.id })}
              rally={{ active: rallyIsHere(selectedItem), onPress: () => onCardRally(selectedItem) }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* "Set as meeting point" asks first: it moves the meeting point on everyone's map. */}
      <MeetingPointConfirm
        place={meetingPointToConfirm}
        onConfirm={(description) => {
          publishSquadWaypoint({ ...meetingPointToConfirm, description });
          notify.success(NOTICES.rally.set(meetingPointToConfirm.name));
          setMeetingPointToConfirm(null);
        }}
        onCancel={() => setMeetingPointToConfirm(null)}
      />
      <MeetingPointConfirm
        clearing
        place={rallyToClear}
        onConfirm={() => {
          socket.emit('clear-waypoint', squadCode);
          notify.success(NOTICES.rally.cleared);
          setRallyToClear(null);
        }}
        onCancel={() => setRallyToClear(null)}
      />

      {/* Nearby Join (Stage 6): who is close by, names only (components/nearby/Nearby.jsx). */}
      {nearbyOn && (
        <NearbySheet
          open={showNearby && hasJoinedSquad && canModerate}
          onClose={() => { setShowNearby(false); nearby.reset(); }}
          state={nearby.state}
          rows={nearby.rows}
          onScan={nearby.scan}
          onToggle={nearby.toggle}
          onInvite={nearby.invite}
          onInviteAll={nearby.inviteAll}
        />
      )}

      {/* The Group Lead's join requests (components/group/JoinRequests.jsx): Waiting only. */}
      <JoinRequests
        open={showRequestsModal && canModerate}
        onClose={() => setShowRequestsModal(false)}
        requests={pendingRequests}
        code={squadCode}
        onAdmitAll={isOwnAdmin ? admitAll : undefined}
        leave={leave.requests.length ? {
          requests: leave.requests,
          offset: leave.offset,
          pending: leave.pending,
          onAnswer: (request, approved) => leave.answer(request.uid, approved),
        } : undefined}
        onAnswer={(request, approved) => {
          // The squad the request was made to, not merely the one on screen.
          socket.emit('resolve-access', { targetId: request.targetId, roomCode: request.roomCode || squadCode, approved });
          setPendingRequests(prev => prev.filter(p => p.targetId !== request.targetId));
        }}
      />

      <FriendRequests
        open={showFriendRequests}
        onClose={() => setShowFriendRequests(false)}
        requests={friends.incoming}
        onAccept={(uid) => friendAction(friends.accept(uid))}
        onDecline={(uid) => friendAction(friends.remove(uid))}
      />

      {/* The activity log, for the Group Lead and moderators; blocked people, the Group Lead's. */}
      <ActivityLog
        open={showActivityLog && canModerate}
        onClose={() => setShowActivityLog(false)}
        entries={activityLog}
        onExport={exportLog}
      />
      <BlockedList
        open={showBlocked && isOwnAdmin}
        onClose={() => setShowBlocked(false)}
        blocked={blockedPeople}
        onUnblock={unblock}
      />

      {/* The Group Lead's locations table (components/group/LocationsTable.jsx). */}
      <LocationsTable
        open={showTelemetryModal && Boolean(rawTelemetryData)}
        members={users}
        rowFor={(member) => {
          const cacheData = rawTelemetryData?.[member.id];
          // Read defensively: a server that predates normalised records sends a member's raw
          // cache entry, which has lat/lng/lastSeen/battery until their first heartbeat adds
          // latitude/longitude/timestamp/batteryLevel. A bare `latitude.toFixed()` took the
          // whole app down on one.
          return {
            latitude: finiteOrNull(cacheData?.latitude) ?? finiteOrNull(cacheData?.lat),
            longitude: finiteOrNull(cacheData?.longitude) ?? finiteOrNull(cacheData?.lng),
            battery: batteryReading(cacheData),
            freshness: getSignalFreshness(cacheData?.timestamp ?? cacheData?.lastSeen),
          };
        }}
        sync={telemetrySync}
        onRefresh={requestTelemetrySync}
        onClose={() => setShowTelemetryModal(false)}
      />

      {/* --- SETTINGS (components/settings/SettingsHost.jsx) --- its open flag is not App's state. */}
      <SettingsHost
        polling={sysConfig.polling}
        onPolling={(v) => toggleConfig('polling', v)}
        arFidelity={sysConfig.arFidelity}
        onArFidelity={(v) => toggleConfig('arFidelity', v)}
        alertSounds={sysConfig.audio}
        onAlertSounds={(on) => toggleConfig('audio', on)}
        isSatellite={isSatellite}
        onSatellite={setIsSatellite}
        mapStatus={mapStatus}
        arFeatureOverrides={sysConfig.arFeatureOverrides}
        onArFeatureOverride={(feature, v) => toggleConfig(`arFeatureOverrides.${feature}`, v)}
        update={{
          installedVersion: appUpdate.installedVersion,
          supported: appUpdate.supported,
          status: appUpdate.status,
          onCheck: () => appUpdate.check({ manual: true }),
        }}
        onOpenGuide={() => setGuideOpen(true)}
        backgroundSharing={backgroundSharing}
        group={squadCode}
        onSignOut={handleLogout}
        onAdmin={isAdmin ? () => setShowAdminSettings(true) : undefined}
      />
      {/* How LOCUS works, from Settings: the guide over Settings, until it is closed. */}
      {guideOpen && <Guide zIndex={SETTINGS_Z + 1} onDone={() => setGuideOpen(false)} />}
      {/* --- END OF MODALS --- */}

      {/* The owner's admin tools (components/admin/AdminTools.jsx). */}
      <AdminTools
        open={showAdminSettings && isAdmin}
        email={user?.email}
        name={user?.displayName}
        recording={isRecordingPath}
        points={recordedCoords.length}
        // Recording a path and placing a new place both take map taps, and their bars stand in the
        // same spot: one at a time. Recording used to take the taps meant for the place.
        onRecord={() => { setIsPlacing(false); setIsRecordingPath(true); setShowAdminSettings(false); }}
        onPublish={publishRecordedRoute}
        onAbort={abortRecording}
        onClose={() => setShowAdminSettings(false)}
        added={addedPlaces}
        onAddPlace={() => {
          if (isRecordingPath) {
            notify.warning(ADD_PLACE_PROBLEMS.recording);
            return;
          }
          setIsPlacing(true);
          setShowAdminSettings(false);
        }}
        onRemovePlace={removePlace}
        removingId={removingPlaceId}
      />
      {/* Add Place: choose the spot on the map, then name it (components/admin/AddPlace.jsx). */}
      {isAdmin && isPlacing && <PlacingBar onCancel={cancelAddPlace} />}
      {isAdmin && (
        <AddPlaceSheet
          key={draftPlace ? `${draftPlace.lat},${draftPlace.lng}` : 'none'}
          open={Boolean(draftPlace)}
          lat={draftPlace?.lat}
          lng={draftPlace?.lng}
          saving={savingPlace}
          problem={placeProblem}
          onSave={(fields) => saveDraftPlace({ ...fields, lat: draftPlace.lat, lng: draftPlace.lng })}
          onCancel={cancelAddPlace}
        />
      )}

      {/* --- TURN-BY-TURN NAVIGATION OVERLAYS --- */}
      {/* Arrival Panel when destination is reached */}
      <AnimatePresence>
        {isNavigatingMode && navigationController.hasArrived && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 bottom-24 md:inset-x-auto md:left-1/2 md:-translate-x-1/2 md:w-96 z-[1000] pointer-events-auto"
          >
            <ArrivalPanel
              destinationName={activeNavTarget?.name}
              onDismiss={() => {
                setIsNavigatingMode(false);
                clearRoute();
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========== MOBILE BOTTOM BAR (src/components/BottomTabBar.jsx) ========== */}
      {!isNavigatingMode && (
        <BottomTabBar
          keyboardUp={keyboardUp}
          activeId={sheetOpen ? mobileView : 'grid'}
          tabs={[
            // Map only navigates. It used to toggle satellite on every tap as well, so coming
            // back to the map from Group or Scan flipped the map style; satellite has its own
            // control on the map.
            { id: 'grid', label: TABS.map, Icon: Map, flourish: 'lift' },
            { id: 'matrix', label: 'Buildings', Icon: Building2, flourish: 'lift' },
            // The people waiting to join, on Group, for whoever may let them in.
            { id: 'squad', label: TABS.group, Icon: Users, flourish: 'pop', badge: canModerate ? { count: pendingRequests.length + leave.requests.length, label: LEAD_TOOLS.waiting(pendingRequests.length + leave.requests.length) } : undefined },
          ]}
          sosTrigger={
            accessStatus === 'granted' ? (
              <SosTrigger
                socket={socket}
                getLocation={() => liveLocationRef.current}
                roomCode={squadCode}
                senderName={user.displayName}
                outbox={sosOutbox}
                held={sosHeld}
                sharingMode={telemetryMode}
                onSend={timed.onSosSent}
                layout="tab"
              />
            ) : null
          }
          onSelect={(id) => {
            const current = sheetOpen ? mobileView : 'grid';
            if (id !== current) haptic('select');
            if (id === 'grid') {
              setMobileView('grid');
            } else {
              setMobileView(id); setActiveTab(id === 'matrix' ? 'buildings' : 'users'); setSelectedItem(null);
            }
          }}
        />
      )}

      {/* The meeting point button (two steps: tap it, then tap the map). On a phone it stays put
          under the Buildings / Group panel (z 1050 < 1060), which slides over it and away again,
          and is inert while the panel is open; it used to vanish the moment the tab was tapped.
          Not while the top bar's search keeps the panel under the bar (z 900): it would stand on it. */}
      {!isNavigatingMode && !keyboardUp && !(isMobile && sheetOpen && topSearchFocused) && !(selectedItem && activeTab === 'buildings') && (
        <div inert={isMobile && sheetOpen}>
          <MeetingPointButton choosing={isTargetingMode} onToggle={() => setIsTargetingMode(!isTargetingMode)} />
        </div>
      )}

      {/* Leaving, confirmed (components/group/LeaveGroup.jsx). */}
      <LeaveGroupConfirm
        open={showLeaveConfirm && hasJoinedSquad}
        code={squadCode}
        isLead={squadRole === 'OWNER'}
        alone={users.length === 0 && ghostMembers.length === 0}
        onCancel={() => setShowLeaveConfirm(false)}
        request={leaveIsRequest}
        onLeave={confirmLeave}
      />

      {/* A member's options (components/group/MemberOptions.jsx): Ping, Show on map, Find with
          AR Scan, and the Group Lead's Remove and block behind its confirmation. */}
      <MemberOptions
        member={optionsMember}
        me={liveLocation}
        heading={heading}
        headingLive={hasHeadingReading}
        isLead={mayRemove(optionsMember)}
        onRemove={kickMember}
        friend={friendFor(optionsMember)}
        moderator={isOwnAdmin && optionsMember?.role && optionsMember.role !== 'admin' && optionsMember.status !== 'GHOST'
          ? { is: optionsMember.role === 'moderator', onChange: setMemberModerator }
          : undefined}
        onClose={() => setOptionsMemberId(null)}
        onNavigate={(m) => {
          handleWaypointSelect({ lat: m.lat, lng: m.lng, name: m.name, id: m.id });
          handleFocus({ lat: m.lat, lng: m.lng }, null);
          if (isMobile) setMobileView('grid');
        }}
        onPing={sendPing}
        onShowOnMap={(m) => {
          setOptionsMemberId(null);
          focusMember(m);
        }}
        onArScan={(m) => setArTarget(arTargetForMember(m))}
        onRemoveAndBlock={isOwnAdmin ? toggleBlock : undefined}
      />

      {/* The camera explainer, before AR Scan opens, only until the camera has been allowed.
          Not now leaves AR Scan closed, as AR Scan's own Cancel does. */}
      <CameraExplainer
        open={Boolean(arTarget) && !arScanReady}
        onContinue={() => setCameraExplained(true)}
        onNotNow={() => setArTarget(null)}
      />

      {arTarget && arScanReady && (
        <ARCompass
          target={arTarget}
          liveLocation={liveLocation}
          speedMps={liveSpeed}
          squadMembers={users.filter(u => !blockedUserIds.includes(u.id))}
          buildings={arBuildings}
          selfUid={user?.uid ?? null}
          routePath={arRoutePathFor(arTarget, { personalTarget, personalRoute, activeWaypoint, walkingRoute, selectedPlace: arSelectedPlace, selectedRoute: arPlaceRoute })}
          focusMode={arFocused}
          onLeaveFocus={() => setArReleasedFor(arTarget)}
          fidelity={sysConfig.arFidelity}
          overrides={sysConfig.arFeatureOverrides}
          onClose={() => setArTarget(null)}
          onChooseTarget={setArTarget}
          meetingPoint={activeWaypoint}
          onCameraStarted={() => { rememberCameraAllowed(); setCameraAllowed(true); }}
        />
      )}

      {/* ========== DESKTOP FLOATING SOS TRIGGER (Mobile is inside BottomTabBar) ========== */}
      {!isNavigatingMode && accessStatus === 'granted' && (
        <div className="hidden md:block fixed bottom-6 left-[23rem] z-[10001] pointer-events-auto">
          <SosTrigger
            socket={socket}
            getLocation={() => liveLocationRef.current}
            roomCode={squadCode}
            senderName={user.displayName}
            outbox={sosOutbox}
            held={sosHeld}
            sharingMode={telemetryMode}
            onSend={timed.onSosSent}
            layout="floating"
          />
        </div>
      )}

      {/* ========== UPDATES: APK modal + JS-only restart strip (mandatory is gated far above) ========== */}
      {updateOverlay}

      {/* ========== INCOMING SOS (stays up until acknowledged) ========== */}
      {sosOverlay}
    </div>
  );
};

export default App;

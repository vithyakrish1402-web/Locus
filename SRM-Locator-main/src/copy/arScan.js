// The words of AR Scan (redesign AR Scan batch): its controls, the target picker, the readout
// and its notices. One place, so the wording is reviewed whole.

export const AR_CONTROLS = {
  close: 'Close AR Scan',
  finding: 'Finding',
  chooseTarget: (name) => `Finding ${name}. Choose what to find`,
  align: 'Align',
  alignLabel: 'Align with the building in the middle of the view',
  reset: 'Reset',
  resetLabel: 'Reset the alignment',
};

// The target picker: people in your group first, then places, with search.
export const AR_PICKER = {
  title: 'What do you want to find?',
  search: 'Search places and people',
  people: 'People in your group',
  places: 'Places nearby',
  meetingPoint: 'Meeting point',
  meetingPointAt: (name) => `Meeting point · ${name}`,
  current: 'Finding now',
  nothing: (query) => `Nothing called "${query}"`,
};

// Focus mode: aimed at a building, AR Scan shows only its tag. The tag is then a button
// (this is its screen-reader name); tapping it shows every tag again.
export const AR_FOCUS = {
  showAll: (name) => `Showing only ${name}. Show all places`,
};

// The readout at the bottom of AR Scan: how far, which way, and the walk (only along a
// real route). The direction and walk words are the place card's (copy/place.js).
export const AR_READOUT = {
  label: (name) => `How far to ${name}`,
  noFix: 'Waiting for your location',
  // GPS too rough to measure from (hooks/useArPosition.js): no distance from a stale spot.
  lowAccuracy: 'Location is rough here. Distance will show when it settles.',
};

// ALIGN's answers, and the compass refusal: plain words, as a notice. A refusal is an
// ordinary problem (amber), never red.
export const AR_ALIGN = {
  refused: {
    'no-landmark': 'Point at a building first, with its label in the middle of the view.',
    gps: 'Your location isn’t accurate enough to align yet. Wait a moment and try again.',
    'too-close': 'You’re too close to that building to align on it. Try one further away.',
    'not-centred': 'That building is too far from the middle. Point straight at it and try again.',
    walking: 'Stand still to align. While you walk, the direction comes from your movement.',
  },
  aligned: (name) => `Aligned on ${name}`,
  // AR Scan stays on its start screen without the compass, so this says how to go on.
  compassRefused: 'AR Scan needs compass access to point the way. Allow it, then tap Start AR Scan again.',
};

// AR Scan's notices, under its top controls. All ordinary problems: amber, never red.
export const AR_NOTICES = {
  calibrate: {
    title: 'Calibrate your compass',
    body: 'Move your phone in a figure 8 a few times.',
  },
  cameraOff: {
    title: 'Camera is off',
    body: 'The arrow still points the way. To use the camera:',
    steps: [
      'Open your phone’s Settings.',
      'Tap Apps, then LOCUS, then Permissions.',
      'Tap Camera and choose Allow.',
      'Close AR Scan and open it again.',
    ],
  },
  tooDark: {
    title: 'Too dark for labels',
    body: 'Labels come back when there’s more light. The arrow still points the way.',
  },
};

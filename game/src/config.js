// Sunset Strikers: every tuning number, team and colour in one place.
// The world is a fixed 1280x720 logical pitch; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second at any refresh rate. */
export const STEP = 1 / 60;

/** The pitch rectangle inside the stands, and the goal mouths cut into its ends. */
export const PITCH = {
  left: 72,
  right: 1208,
  top: 104,
  bottom: 688,
  goalWidth: 26, // how far each goal box sticks out past the line
  goalMouth: 176, // the opening a goal can be scored through
};

/** A full match, in seconds of play; the clock counts down and the match ends at zero. */
export const MATCH = {
  lengthSeconds: 120,
  celebrationSeconds: 3.2,
  kickoffSeconds: 0.9,
  goalKickSeconds: 1.1,
};

export const BALL = {
  radius: 8,
  friction: 0.42, // fraction of speed lost per second while rolling free
  dribbleSpeed: 1.0, // carried ball keeps up with its owner
  pickupRange: 17,
  kickCooldown: 0.22,
};

export const PLAYER = {
  radius: 14,
  walkSpeed: 218,
  sprintSpeed: 318,
  accel: 1500,
  staminaMax: 100,
  staminaDrain: 26, // per second while sprinting
  staminaRegen: 15, // per second while not sprinting
  staminaFloor: 0.32, // a drained player still moves, at this share of sprint gain
  tackleRange: 24,
  tackleCooldown: 0.7,
  passSpeed: 560,
  shootSpeed: 760,
  keeperSpeed: 265,
  keeperReach: 30,
};

/** The two clubs: names, kits and which way each one attacks. */
export const TEAMS = [
  {
    name: 'SUNSET STRIKERS',
    short: 'SUN',
    kit: '#ff8b3d',
    kitTrim: '#ffd23d',
    shorts: '#40260f',
    skin: '#8a5a33',
    attacks: 1, // toward the right-hand goal
  },
  {
    name: 'HARBOR ROVERS',
    short: 'HAR',
    kit: '#2ec4b6',
    kitTrim: '#e8fffb',
    shorts: '#0d3b37',
    skin: '#c98d5f',
    attacks: -1, // toward the left-hand goal
  },
];

export const PALETTE = {
  sky: '#191d2e',
  standDark: '#232842',
  standLight: '#2e3560',
  grassA: '#3e9e4f',
  grassB: '#359548',
  grassEdge: '#2c7f3e',
  line: '#f4f7ee',
  hudBar: '#12152a',
  hudText: '#f5f2e8',
  hudMuted: '#9aa3c0',
  gold: '#ffd23d',
  shadow: 'rgba(10, 20, 10, 0.28)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Formation spots as fractions of the pitch (x toward own goal is 0), per team size 5 (keeper first). */
export const FORMATION = [
  { x: 0.045, y: 0.5 }, // goalkeeper
  { x: 0.24, y: 0.28 }, // left defender
  { x: 0.24, y: 0.72 }, // right defender
  { x: 0.46, y: 0.5 }, // midfielder
  { x: 0.66, y: 0.5 }, // forward
];

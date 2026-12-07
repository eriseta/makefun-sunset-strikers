// Sunset Strikers: shared constants for the 5v5 arcade soccer match.
// The pitch is drawn on a 960x600 canvas: a scoreboard bar on top, crowd
// stands above and below the pitch, two goals on the left and right ends.
export const CANVAS_W = 960;
export const CANVAS_H = 600;

export const PITCH = { x: 40, y: 92, w: 880, h: 456 };
export const PITCH_CX = PITCH.x + PITCH.w / 2;
export const PITCH_CY = PITCH.y + PITCH.h / 2;

export const GOAL_DEPTH = 18;
export const GOAL_MOUTH = 130;

export const MATCH_SECONDS = 120;
export const PLAYER_R = 13;
export const BALL_R = 8;

export const TEAM_HOME = {
  key: 'home',
  name: 'Sunset Strikers',
  short: 'SUN',
  color: '#ff7a1a',
  dark: '#b85c00',
  trim: '#ffffff',
  attack: 1,
};
export const TEAM_AWAY = {
  key: 'away',
  name: 'Rivertown Rovers',
  short: 'RIV',
  color: '#1f6fb2',
  dark: '#0f4a7d',
  trim: '#ffffff',
  attack: -1,
};

export function teamOf(key) {
  return key === 'home' ? TEAM_HOME : TEAM_AWAY;
}

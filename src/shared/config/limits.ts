// How many characters each kind of text field takes: a mirror of the
// backend's core/limits.ts, so a field is refused here with a clear message
// before the API would refuse it. Change them together.
export const LIMITS = {
  PERSON_NAME: 50,
  EMAIL: 254,
  PHONE: 20,
  DESCRIPTION: 1000,
  NOTE: 500,
  TEAM_NAME: 80,
} as const;

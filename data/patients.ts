/** Synthetic patient data. Nothing here is a real person. */

export interface TestPatient {
  firstName: string;
  lastName: string;
  dob: string; // YYYY-MM-DD
  sex: 'Female' | 'Male';
}

/** A unique last name per call, so tests never collide on a shared server. */
export function uniqueLastName(prefix = 'Testpatient'): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `${prefix}${stamp}${rand}`.replace(/[0-9]/g, (d) => 'ABCDEFGHIJ'[Number(d)]);
}

const FIRST_NAMES = ['Alex', 'Casey', 'Drew', 'Jamie', 'Morgan', 'Quinn', 'Robin', 'Taylor'];
const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

/**
 * A random date of birth between 1950 and 2000. OpenEMR's duplicate check lists every
 * patient who shares a first name or date of birth, so varying both keeps that list short
 * on a server that already holds earlier test runs.
 */
export function randomAdultDob(): string {
  const year = 1950 + Math.floor(Math.random() * 51);
  const month = 1 + Math.floor(Math.random() * 12);
  const day = 1 + Math.floor(Math.random() * 28);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function newPatient(overrides: Partial<TestPatient> = {}): TestPatient {
  return {
    firstName: pick(FIRST_NAMES),
    lastName: uniqueLastName(),
    dob: randomAdultDob(),
    sex: 'Female',
    ...overrides,
  };
}

/** Whole years between a date of birth and today, the way a clinic counts age. */
export function ageToday(dob: string, today = new Date()): number {
  const [y, m, d] = dob.split('-').map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1;
  return age;
}

/** A date of birth that makes the patient exactly `years` old today (birthday on Jan 1). */
export function dobForAge(years: number, today = new Date()): string {
  return `${today.getFullYear() - years}-01-01`;
}

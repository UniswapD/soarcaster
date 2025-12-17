import { normalizeAngle, angleDifference, isAngleInRange, angleDistanceToRange } from './angles';

describe('normalizeAngle', () => {
  test('keeps 0-359 unchanged', () => {
    expect(normalizeAngle(0)).toBe(0);
    expect(normalizeAngle(180)).toBe(180);
    expect(normalizeAngle(359)).toBe(359);
  });
  test('wraps 360+', () => {
    expect(normalizeAngle(360)).toBe(0);
    expect(normalizeAngle(450)).toBe(90);
  });
  test('handles negative', () => {
    expect(normalizeAngle(-10)).toBe(350);
    expect(normalizeAngle(-90)).toBe(270);
  });
});

describe('angleDifference', () => {
  test('same angle = 0', () => {
    expect(angleDifference(90, 90)).toBe(0);
  });
  test('opposite = 180', () => {
    expect(angleDifference(0, 180)).toBe(180);
  });
  test('handles wraparound', () => {
    expect(angleDifference(350, 10)).toBe(20);
    expect(angleDifference(355, 5)).toBe(10);
  });
});

describe('isAngleInRange', () => {
  test('normal range', () => {
    expect(isAngleInRange(135, 90, 180)).toBe(true);
    expect(isAngleInRange(45, 90, 180)).toBe(false);
  });
  test('wraparound range (350 to 10)', () => {
    expect(isAngleInRange(0, 350, 10)).toBe(true);
    expect(isAngleInRange(355, 350, 10)).toBe(true);
    expect(isAngleInRange(180, 350, 10)).toBe(false);
  });
});

describe('angleDistanceToRange', () => {
  test('inside range = 0', () => {
    expect(angleDistanceToRange(135, 90, 180)).toBe(0);
  });
  test('outside range', () => {
    expect(angleDistanceToRange(45, 90, 180)).toBe(45);
  });
});

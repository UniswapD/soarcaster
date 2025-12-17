export function normalizeAngle(deg: number): number {
  let normalized = deg % 360;
  if (normalized < 0) normalized += 360;
  return normalized;
}

export function angleDifference(a: number, b: number): number {
  const diff = Math.abs(normalizeAngle(a) - normalizeAngle(b));
  return diff > 180 ? 360 - diff : diff;
}

export function isAngleInRange(angle: number, min: number, max: number): boolean {
  const a = normalizeAngle(angle);
  const minN = normalizeAngle(min);
  const maxN = normalizeAngle(max);
  
  if (minN <= maxN) {
    return a >= minN && a <= maxN;
  } else {
    return a >= minN || a <= maxN;
  }
}

export function angleDistanceToRange(angle: number, min: number, max: number): number {
  if (isAngleInRange(angle, min, max)) {
    return 0;
  }
  const distToMin = angleDifference(angle, min);
  const distToMax = angleDifference(angle, max);
  return Math.min(distToMin, distToMax);
}

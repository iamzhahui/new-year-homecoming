export const WEST_STEPS = [12, 13, 0];
export const WEST_LANTERN = 1;
export const WEST_MASK = (1 << 12) | (1 << 13) | 3;
export const westSegment = (bits) =>
  bits & 1 ? 3 : bits & (1 << 13) ? 2 : bits & (1 << 12) ? 1 : 0;
export const westRequired = (step, guided) =>
  step === 13 ? 1 << 12 : guided && step === 0 ? (1 << 12) | (1 << 13) : 0;
export const canWestStep = (bits, step, guided = true) => {
  const required = westRequired(step, guided);
  return (bits & required) === required;
};
export const westMarks = [-3.3, -1.1, 0.9, 2.8];
export function westWarmth(bits) { return (bits & (1 << WEST_LANTERN)) !== 0; }

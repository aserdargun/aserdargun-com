export const RHO = 1000;
export const G = 9.80665;
export const m3hToM3s = (q: number) => q / 3600;
export const headToBar = (h: number) => (RHO * G * h) / 100000;
export const barToHead = (p: number) => (p * 100000) / (RHO * G);
export const hydraulicPowerKW = (q: number, h: number, efficiency: number) =>
  (RHO * G * m3hToM3s(q) * h) / efficiency / 1000;
export const energyKWh = (kw: number, seconds: number) => (kw * seconds) / 3600;

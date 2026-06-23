export interface EvModel {
  batteryKwh: number;
  consumptionKwhPer100: number;
  startSoc: number;
  targetSoc: number;
  reserveSoc: number;
}

export const DEFAULT_EV: EvModel = {
  batteryKwh: 60,
  consumptionKwhPer100: 18,
  startSoc: 0.8,
  targetSoc: 0.8,
  reserveSoc: 0.1,
};

export function rangeForSocWindow(ev: EvModel, fromSoc: number, toSoc: number): number {
  const usableKwh = ev.batteryKwh * (fromSoc - toSoc);
  if (usableKwh <= 0) return 0;
  return (usableKwh / ev.consumptionKwhPer100) * 100;
}

export function energyForKm(ev: EvModel, km: number): number {
  return (km / 100) * ev.consumptionKwhPer100;
}

export function chargeMinutes(
  ev: EvModel,
  fromSoc: number,
  toSoc: number,
  powerKw: number
): number {
  const addKwh = ev.batteryKwh * Math.max(0, toSoc - fromSoc);
  const effectiveKw = powerKw * 0.9;
  if (effectiveKw <= 0) return 0;
  return (addKwh / effectiveKw) * 60;
}
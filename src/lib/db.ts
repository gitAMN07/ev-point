import { MOCK_STATIONS } from "../data/mockStations";
import type { Station } from "../types";

const DELAY = 400;

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function fetchStations(): Promise<Station[]> {
  await wait(DELAY)
  return structuredClone(MOCK_STATIONS);
}

export async function fetchStation(id: string): Promise<Station | null> {
  await wait(DELAY / 2);
  return MOCK_STATIONS.find((s) => s.id === id) ?? null;
}
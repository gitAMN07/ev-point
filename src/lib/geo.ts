import type { LatLng } from "../types";

export const CITIES: Record<string, LatLng> = {
  "алматы": { lat: 43.2389, lng: 76.8897 },
  "астана": { lat: 51.1605, lng: 71.4704 },
  "нур-султан": { lat: 51.1605, lng: 71.4704 },
  "караганда": { lat: 49.8047, lng: 73.1094 },
  "шымкент": { lat: 42.3417, lng: 69.5901 },
  "тараз": { lat: 42.9000, lng: 71.3667 },
  "актобе": { lat: 50.2839, lng: 57.1670 },
  "атырау": { lat: 47.0945, lng: 51.9238 },
  "павлодар": { lat: 52.2873, lng: 76.9674 },
  "костанай": { lat: 53.2144, lng: 63.6246 },
  "семей": { lat: 50.4111, lng: 80.2275 },
  "усть-каменогорск": { lat: 49.9486, lng: 82.6279 },
  "оскемен": { lat: 49.9486, lng: 82.6279 },
  "балхаш": { lat: 46.8444, lng: 74.9947 },
};

export function geocodeCity(name: string): LatLng | null {
  const key = name.trim().toLowerCase();
  if (CITIES[key]) return CITIES[key];
  const hit = Object.keys(CITIES).find((c) => c.includes(key) || key.includes(c));
  return hit ? CITIES[hit] : null;
}

export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(h));
}
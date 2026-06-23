import type { Station, LatLng } from "../types";
import { distanceKm } from "./geo";
import {
  type EvModel,
  rangeForSocWindow,
  energyForKm,
  chargeMinutes,
} from "./ev";

export type RoutePoint = [number, number];

export interface RoadRoute {
  geometry: RoutePoint[];
  distanceKm: number;
  durationMin: number;
}

const OSRM = "https://router.project-osrm.org/route/v1/driving";

export async function fetchRoadRoute(
  origin: LatLng,
  destination: LatLng,
  via: LatLng[] = []
): Promise<RoadRoute> {
  const pts = [origin, ...via, destination]
    .map((p) => `${p.lng},${p.lat}`)
    .join(";");
  const url = `${OSRM}/${pts}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OSRM ${res.status}`);
  const data = await res.json();
  if (data.code !== "Ok" || !data.routes?.length) {
    throw new Error("Маршрут по дорогам не найден");
  }
  const r = data.routes[0];
  return {
    geometry: r.geometry.coordinates as RoutePoint[],
    distanceKm: r.distance / 1000,
    durationMin: r.duration / 60,
  };
}

export interface RoadMatrix {
  distancesKm: number[][];
  durationsMin: number[][];
}

export async function fetchRoadMatrix(points: LatLng[]): Promise<RoadMatrix> {
  const coords = points.map((p) => `${p.lng},${p.lat}`).join(";");
  const url = `${OSRM}/${coords}?annotations=distance,duration`;
  const tableUrl = url.replace("/route/v1/driving/", "/table/v1/driving/");
  const res = await fetch(tableUrl);
  if (!res.ok) throw new Error(`OSRM table ${res.status}`);
  const data = await res.json();
  if (data.code !== "Ok" || !data.durations) {
    throw new Error("Матрица расстояний недоступна");
  }
  const durationsMin = (data.durations as number[][]).map((row) =>
    row.map((s) => s / 60)
  );
  const distancesKm = data.distances
    ? (data.distances as number[][]).map((row) => row.map((m) => m / 1000))
    : durationsMin.map((row) => row.map((min) => (min / 60) * 85));
  return { distancesKm, durationsMin };
}

export interface ChargeStop {
  station: Station;
  atKm: number;
  socArrive: number;
  socDepart: number;
  chargeMin: number;
}

export interface TripPlan {
  stops: ChargeStop[];
  feasible: boolean;
  reason?: string;
  drivingMin: number;
  chargingMin: number;
}

export function planTripViaGraph(
  stations: Station[],
  matrix: RoadMatrix,
  ev: EvModel
): TripPlan {
  const n = stations.length;
  const START = 0;
  const FINISH = n + 1;
  const dist = matrix.distancesKm;
  const dur = matrix.durationsMin;

  const reachFromFull = rangeForSocWindow(ev, ev.targetSoc, ev.reserveSoc);
  const reachFromStart = rangeForSocWindow(ev, ev.startSoc, ev.reserveSoc);

  interface QItem {
    node: number;
    cost: number;
    prev: number;
    socOnArrive: number;
  }

  const best = new Array(n + 2).fill(Infinity);
  const prev = new Array(n + 2).fill(-1);
  const pq: QItem[] = [{ node: START, cost: 0, prev: -1, socOnArrive: ev.startSoc }];
  best[START] = 0;

  const reachOf = (node: number) => (node === START ? reachFromStart : reachFromFull);

  while (pq.length > 0) {
    pq.sort((a, b) => a.cost - b.cost);
    const cur = pq.shift()!;
    if (cur.cost > best[cur.node]) continue;
    if (cur.node === FINISH) break;

    const reach = reachOf(cur.node);

    const neighbors: number[] = [];
    for (let s = 1; s <= n; s++) if (s !== cur.node) neighbors.push(s);
    neighbors.push(FINISH);

    for (const nb of neighbors) {
      const legKm = dist[cur.node][nb];
      if (!isFinite(legKm) || legKm > reach) continue;

      const driveMin = dur[cur.node][nb];
      let chargeMin = 0;
      if (nb !== FINISH) {
        const st = stations[nb - 1];
        const socArrive = ev.targetSoc - energyForKm(ev, legKm) / ev.batteryKwh;
        chargeMin = chargeMinutes(
          ev,
          Math.max(socArrive, ev.reserveSoc),
          ev.targetSoc,
          st.powerKw
        );
      }
      const newCost = cur.cost + driveMin + chargeMin;
      if (newCost < best[nb]) {
        best[nb] = newCost;
        prev[nb] = cur.node;
        pq.push({ node: nb, cost: newCost, prev: cur.node, socOnArrive: ev.targetSoc });
      }
    }
  }

  if (best[FINISH] === Infinity) {
    return {
      stops: [],
      feasible: false,
      reason:
        "Нет проходимого маршрута: между станциями плечи длиннее запаса хода. " +
        "Увеличьте заряд/ёмкость в «Авто» или уменьшите резерв.",
      drivingMin: 0,
      chargingMin: 0,
    };
  }

  const path: number[] = [];
  for (let v = FINISH; v !== -1; v = prev[v]) path.push(v);
  path.reverse();

  const stops: ChargeStop[] = [];
  let cumKm = 0;
  let soc = ev.startSoc;
  for (let i = 1; i < path.length; i++) {
    const fromNode = path[i - 1];
    const toNode = path[i];
    const legKm = dist[fromNode][toNode];
    cumKm += legKm;
    if (toNode === FINISH) break;
    const st = stations[toNode - 1];
    const socArrive = soc - energyForKm(ev, legKm) / ev.batteryKwh;
    const socDepart = Math.max(ev.targetSoc, socArrive);
    stops.push({
      station: st,
      atKm: cumKm,
      socArrive,
      socDepart,
      chargeMin: chargeMinutes(ev, Math.max(socArrive, ev.reserveSoc), socDepart, st.powerKw),
    });
    soc = socDepart;
  }

  return {
    stops,
    feasible: true,
    drivingMin: 0,
    chargingMin: stops.reduce((a, s) => a + s.chargeMin, 0),
  };
}


interface OnRouteStation {
  station: Station;
  atKm: number;
  offsetKm: number;
}

function cumulativeKm(geometry: RoutePoint[]): number[] {
  const cum = [0];
  for (let i = 1; i < geometry.length; i++) {
    const [lng1, lat1] = geometry[i - 1];
    const [lng2, lat2] = geometry[i];
    cum.push(cum[i - 1] + distanceKm({ lat: lat1, lng: lng1 }, { lat: lat2, lng: lng2 }));
  }
  return cum;
}

function projectStation(
  s: Station,
  geometry: RoutePoint[],
  cum: number[]
): { atKm: number; offsetKm: number } {
  let bestD = Infinity;
  let bestIdx = 0;
  for (let i = 0; i < geometry.length; i++) {
    const [lng, lat] = geometry[i];
    const d = distanceKm({ lat: s.lat, lng: s.lng }, { lat, lng });
    if (d < bestD) {
      bestD = d;
      bestIdx = i;
    }
  }
  return { atKm: cum[bestIdx], offsetKm: bestD };
}

export function planTripAlongRoad(
  route: RoadRoute,
  stations: Station[],
  ev: EvModel,
  corridorKm = 30
): TripPlan {
  const cum = cumulativeKm(route.geometry);
  const totalKm = route.distanceKm;

  const onRoute: OnRouteStation[] = stations
    .filter((s) => s.status !== "offline")
    .map((s) => {
      const { atKm, offsetKm } = projectStation(s, route.geometry, cum);
      return { station: s, atKm, offsetKm };
    })
    .filter((o) => o.offsetKm <= corridorKm)
    .sort((a, b) => a.atKm - b.atKm);

  const stops: ChargeStop[] = [];
  let posKm = 0;
  let soc = ev.startSoc;
  let safety = 0;

  while (safety < 200) {
    safety++;
    const reachKm = rangeForSocWindow(ev, soc, ev.reserveSoc);

    if (totalKm - posKm <= reachKm) {
      return {
        stops,
        feasible: true,
        drivingMin: route.durationMin,
        chargingMin: stops.reduce((a, s) => a + s.chargeMin, 0),
      };
    }

    const ahead = onRoute.filter((o) => o.atKm > posKm + 0.5);
    const reachable = ahead.filter((o) => o.atKm + o.offsetKm - posKm <= reachKm);

    if (reachable.length === 0) {
      const next = ahead[0];
      const reason = next
        ? `Не хватает заряда: до станции «${next.station.name}» ` +
          `${Math.round(next.atKm - posKm)} км по трассе, запас ${Math.round(reachKm)} км. ` +
          `Увеличьте заряд/ёмкость в «Авто» или уменьшите резерв.`
        : `Впереди нет зарядных станций в коридоре трассы (${corridorKm} км).`;
      return {
        stops,
        feasible: false,
        reason,
        drivingMin: route.durationMin,
        chargingMin: stops.reduce((a, s) => a + s.chargeMin, 0),
      };
    }

    const pick = reachable[reachable.length - 1];
    const legKm = pick.atKm + pick.offsetKm - posKm;
    const socArrive = soc - energyForKm(ev, legKm) / ev.batteryKwh;
    const socDepart = Math.max(ev.targetSoc, socArrive);
    const chargeMin = chargeMinutes(ev, socArrive, socDepart, pick.station.powerKw);

    stops.push({
      station: pick.station,
      atKm: pick.atKm,
      socArrive,
      socDepart,
      chargeMin,
    });

    posKm = pick.atKm;
    soc = socDepart;

    if (stops.length > onRoute.length + 1) break;
  }

  return {
    stops,
    feasible: false,
    reason: "Не удалось построить маршрут с дозарядкой.",
    drivingMin: route.durationMin,
    chargingMin: stops.reduce((a, s) => a + s.chargeMin, 0),
  };
}

export function planTrip(
  origin: LatLng,
  destination: LatLng,
  stations: Station[],
  ev: EvModel
): TripPlan {
  const usable = stations.filter((s) => s.status !== "offline");

  const directKm = distanceKm(origin, destination);
  const startReach = rangeForSocWindow(ev, ev.startSoc, ev.reserveSoc);

  if (directKm <= startReach) {
    return { stops: [], feasible: true, drivingMin: 0, chargingMin: 0 };
  }

  interface Node {
    pos: LatLng;
    soc: number;
    traveled: number;
    stops: ChargeStop[];
    visited: Set<string>;
  }

  const start: Node = {
    pos: origin,
    soc: ev.startSoc,
    traveled: 0,
    stops: [],
    visited: new Set(),
  };

  const priority = (n: Node) => n.traveled + distanceKm(n.pos, destination);

  const queue: Node[] = [start];
  let safety = 0;
  let bestInfeasible: { reason: string; stops: ChargeStop[] } | null = null;

  while (queue.length > 0 && safety < 5000) {
    safety++;
    queue.sort((a, b) => priority(a) - priority(b));
    const node = queue.shift()!;

    const reach = rangeForSocWindow(ev, node.soc, ev.reserveSoc);

    if (distanceKm(node.pos, destination) <= reach) {
      return {
        stops: node.stops,
        feasible: true,
        drivingMin: 0,
        chargingMin: node.stops.reduce((a, s) => a + s.chargeMin, 0),
      };
    }

    const candidates = usable
      .filter((s) => {
        if (node.visited.has(s.id)) return false;
        const toS = distanceKm(node.pos, { lat: s.lat, lng: s.lng });
        if (toS > reach) return false;
        const remainNow = distanceKm(node.pos, destination);
        const remainAfter = distanceKm({ lat: s.lat, lng: s.lng }, destination);
        const isStartTopUp = node.stops.length === 0 && toS <= 15;
        return isStartTopUp || remainAfter < remainNow - 1;
      })
      .map((s) => ({
        s,
        toS: distanceKm(node.pos, { lat: s.lat, lng: s.lng }),
      }));

    if (candidates.length === 0) {
      if (!bestInfeasible) {
        const nearest = usable
          .filter((s) => !node.visited.has(s.id))
          .map((s) => ({ s, d: distanceKm(node.pos, { lat: s.lat, lng: s.lng }) }))
          .filter((x) => x.d > 1)
          .sort((a, b) => a.d - b.d)[0];
        bestInfeasible = {
          stops: node.stops,
          reason: nearest
            ? `Не хватает заряда: ближайшая станция «${nearest.s.name}» в ${Math.round(
                nearest.d
              )} км, запас ${Math.round(reach)} км.`
            : `Нет доступных зарядных станций по пути.`,
        };
      }
      continue;
    }

    for (const c of candidates) {
      const socArrive = node.soc - energyForKm(ev, c.toS) / ev.batteryKwh;
      const socDepart = Math.max(ev.targetSoc, socArrive);
      const chargeMin = chargeMinutes(ev, socArrive, socDepart, c.s.powerKw);
      const traveled = node.traveled + c.toS;
      const visited = new Set(node.visited);
      visited.add(c.s.id);
      const stop: ChargeStop = {
        station: c.s,
        atKm: traveled,
        socArrive,
        socDepart,
        chargeMin,
      };
      queue.push({
        pos: { lat: c.s.lat, lng: c.s.lng },
        soc: socDepart,
        traveled,
        stops: [...node.stops, stop],
        visited,
      });
    }
  }

  return {
    stops: bestInfeasible?.stops ?? [],
    feasible: false,
    reason:
      bestInfeasible?.reason ??
      `Маршрут с дозарядкой не найден — не хватает станций по пути.`,
    drivingMin: 0,
    chargingMin: 0,
  };
}
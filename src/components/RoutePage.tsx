import { useState } from "react";
import { geocodeCity, CITIES } from "../lib/geo";
import {
  fetchRoadRoute,
  fetchRoadMatrix,
  planTripViaGraph,
  planTripAlongRoad,
  type ChargeStop,
} from "../lib/routing";
import type { EvModel } from "../lib/ev";
import type { Station, LatLng } from "../types";
import { haptic } from "../lib/telegram";

export interface RouteData {
  origin: LatLng;
  destination: LatLng;
  stops: Station[];
  geometry?: [number, number][];
}

interface Props {
  stations: Station[];
  ev: EvModel;
  onRoute: (r: RouteData) => void;
  onClear: () => void;
  onShowMap: () => void;
  onOpenSettings: () => void;
}

const CITY_NAMES = ["Алматы", "Астана", "Шымкент", "Караганда", "Тараз", "Актобе", "Павлодар", "Семей"];

const pct = (x: number) => Math.round(x * 100);
const fmtMin = (min: number) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h} ч ${m} мин` : `${m} мин`;
};

interface Summary {
  km: number;
  driveMin: number;
  chargeMin: number;
  feasible: boolean;
  reason?: string;
  plan: ChargeStop[];
}

export default function RoutePage({ stations, ev, onRoute, onClear, onShowMap, onOpenSettings }: Props) {
  const [from, setFrom] = useState("Алматы");
  const [to, setTo] = useState("Астана");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const build = async () => {
    setErr(null);
    setSummary(null);
    haptic();
    const origin = geocodeCity(from);
    const destination = geocodeCity(to);
    if (!origin || !destination) {
      setErr(`Город не найден. Доступны: ${Object.keys(CITIES).slice(0, 6).join(", ")}…`);
      return;
    }
    if (ev.startSoc <= ev.reserveSoc) {
      setErr("Стартовый заряд должен быть выше резерва (см. Настройки).");
      return;
    }

    setBusy(true);
    try {
      let plan;
      let geometry: [number, number][] | undefined;
      let driveMin = 0;
      let km = 0;

      const usable = stations.filter((s) => s.status !== "offline");

      try {
        const nodes: LatLng[] = [
          origin,
          ...usable.map((s) => ({ lat: s.lat, lng: s.lng })),
          destination,
        ];
        const matrix = await fetchRoadMatrix(nodes);

        plan = planTripViaGraph(usable, matrix, ev);

        const finalRoad = await fetchRoadRoute(
          origin,
          destination,
          plan.stops.map((st) => ({ lat: st.station.lat, lng: st.station.lng }))
        );
        geometry = finalRoad.geometry;
        driveMin = finalRoad.durationMin;
        km = finalRoad.distanceKm;
      } catch {
        try {
          const baseRoad = await fetchRoadRoute(origin, destination);
          plan = planTripAlongRoad(baseRoad, stations, ev);
          if (plan.stops.length > 0) {
            const finalRoad = await fetchRoadRoute(
              origin,
              destination,
              plan.stops.map((st) => ({ lat: st.station.lat, lng: st.station.lng }))
            );
            geometry = finalRoad.geometry;
            driveMin = finalRoad.durationMin;
            km = finalRoad.distanceKm;
          } else {
            geometry = baseRoad.geometry;
            driveMin = baseRoad.durationMin;
            km = baseRoad.distanceKm;
          }
        } catch {
          setErr("Сервис маршрутизации недоступен. Попробуйте ещё раз.");
          setBusy(false);
          return;
        }
      }

      onRoute({ origin, destination, stops: plan.stops.map((s) => s.station), geometry });
      setSummary({
        km: Math.round(km),
        driveMin,
        chargeMin: plan.chargingMin,
        feasible: plan.feasible,
        reason: plan.reason,
        plan: plan.stops,
      });
    } catch (e: any) {
      setErr(`Ошибка построения: ${e?.message ?? e}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <h2 className="page-title">Маршрут</h2>

      <div className="card-block route-inputs">
        <div className="field">
          <label>Откуда</label>
          <input className="input" list="cities" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <button className="swap-btn" onClick={swap} title="Поменять местами">⇅</button>
        <div className="field">
          <label>Куда</label>
          <input className="input" list="cities" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <datalist id="cities">
          {CITY_NAMES.map((c) => <option key={c} value={c} />)}
        </datalist>
      </div>

      <div className="ev-hint" onClick={onOpenSettings}>
        🔋 {ev.batteryKwh} кВт·ч · {ev.consumptionKwhPer100} кВт·ч/100км ·
        старт {pct(ev.startSoc)}% · до {pct(ev.targetSoc)}% · резерв {pct(ev.reserveSoc)}%
        <span className="ev-hint-edit">изменить</span>
      </div>

      <div className="row">
        <button className="btn btn-primary" disabled={busy} onClick={build}>
          {busy ? "Считаю…" : "Построить маршрут"}
        </button>
        <button className="btn" disabled={busy}
          onClick={() => { setSummary(null); setErr(null); onClear(); }}>
          Сброс
        </button>
      </div>

      {err && <p className="error">{err}</p>}

      {summary && (
        <div className="summary">
          <div className="summary-top">
            <span>🛣 {summary.km} км</span>
            <span>🚗 {fmtMin(summary.driveMin)}</span>
            {summary.chargeMin > 0 && <span>⚡ {fmtMin(summary.chargeMin)}</span>}
            <span className="summary-total"><b>Итого {fmtMin(summary.driveMin + summary.chargeMin)}</b></span>
          </div>

          {!summary.feasible && <p className="error">⚠ {summary.reason}</p>}
          {summary.plan.length === 0 && summary.feasible && (
            <p className="info">Зарядка в пути не нужна — хватает заряда.</p>
          )}

          {summary.plan.map((st, i) => (
            <div key={st.station.id} className="stop">
              <div className="stop-num">{i + 1}</div>
              <div className="stop-body">
                <div className="stop-title">{st.station.name} · {st.station.city}</div>
                <div className="hint">
                  ~{Math.round(st.atKm)} км · приехал {pct(st.socArrive)}% →
                  заряд до {pct(st.socDepart)}% · {st.station.powerKw} кВт · ~{fmtMin(st.chargeMin)}
                </div>
              </div>
            </div>
          ))}

          {summary.plan.length > 0 || summary.feasible ? (
            <button className="btn btn-ghost" onClick={onShowMap}>Показать на карте →</button>
          ) : null}
        </div>
      )}
    </div>
  );
}
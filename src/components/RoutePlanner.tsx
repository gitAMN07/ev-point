import { useState } from "react";
import { geocodeCity, distanceKm, CITIES } from "../lib/geo";
import { fetchRoadRoute, planTrip, type ChargeStop } from "../lib/routing";
import { DEFAULT_EV, type EvModel } from "../lib/ev";
import type { Station, LatLng } from "../types";
import { haptic } from "../lib/telegram";

interface RouteData {
  origin: LatLng;
  destination: LatLng;
  stops: Station[];
  geometry?: [number, number][];
}

interface Props {
  stations: Station[];
  onRoute: (r: RouteData) => void;
  onClear: () => void;
}

const CITY_NAMES = ["Алматы", "Астана", "Шымкент", "Караганда", "Тараз", "Актобе", "Павлодар", "Семей"];

function pct(x: number) {
  return Math.round(x * 100);
}
function fmtMin(min: number) {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h} ч ${m} мин` : `${m} мин`;
}

export default function RoutePlanner({ stations, onRoute, onClear }: Props) {
  const [from, setFrom] = useState("Алматы");
  const [to, setTo] = useState("Астана");
  const [ev, setEv] = useState<EvModel>(DEFAULT_EV);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    km: number;
    driveMin: number;
    chargeMin: number;
    feasible: boolean;
    reason?: string;
    plan: ChargeStop[];
  } | null>(null);

  const setEvField = (k: keyof EvModel, v: number) =>
    setEv((prev) => ({ ...prev, [k]: v }));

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
      setErr("Стартовый заряд должен быть выше резерва.");
      return;
    }

    setBusy(true);
    try {
      const plan = planTrip(origin, destination, stations, ev);

      let geometry: [number, number][] | undefined;
      let driveMin = 0;
      let km = 0;
      try {
        const road = await fetchRoadRoute(
          origin,
          destination,
          plan.stops.map((st) => ({ lat: st.station.lat, lng: st.station.lng }))
        );
        geometry = road.geometry;
        driveMin = road.durationMin;
        km = road.distanceKm;
      } catch {
        km =
          plan.stops.length > 0
            ? plan.stops[plan.stops.length - 1].atKm +
              distanceKm(
                { lat: plan.stops[plan.stops.length - 1].station.lat, lng: plan.stops[plan.stops.length - 1].station.lng },
                destination
              )
            : distanceKm(origin, destination);
        driveMin = (km / 90) * 60;
      }

      onRoute({
        origin,
        destination,
        stops: plan.stops.map((st) => st.station),
        geometry,
      });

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
    <div className="planner">
      <div className="field">
        <label>Откуда</label>
        <input className="input" list="cities" value={from} onChange={(e) => setFrom(e.target.value)} />
      </div>
      <div className="field">
        <label>Куда</label>
        <input className="input" list="cities" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      <datalist id="cities">
        {CITY_NAMES.map((c) => <option key={c} value={c} />)}
      </datalist>

      <div className="ev-grid">
        <div className="field">
          <label>Ёмкость, кВт·ч</label>
          <input className="input" type="number" min={10} max={150} value={ev.batteryKwh}
            onChange={(e) => setEvField("batteryKwh", Number(e.target.value))} />
        </div>
        <div className="field">
          <label>Расход, кВт·ч/100км</label>
          <input className="input" type="number" min={8} max={40} step={0.5} value={ev.consumptionKwhPer100}
            onChange={(e) => setEvField("consumptionKwhPer100", Number(e.target.value))} />
        </div>
      </div>

      <label className="range-label">
        Старт: <b>{pct(ev.startSoc)}%</b>
        <input type="range" min={0.2} max={1} step={0.05} value={ev.startSoc}
          onChange={(e) => setEvField("startSoc", Number(e.target.value))} />
      </label>
      <label className="range-label">
        Заряжать до: <b>{pct(ev.targetSoc)}%</b>
        <input type="range" min={0.5} max={1} step={0.05} value={ev.targetSoc}
          onChange={(e) => setEvField("targetSoc", Number(e.target.value))} />
      </label>
      <label className="range-label">
        Резерв: <b>{pct(ev.reserveSoc)}%</b>
        <input type="range" min={0} max={0.3} step={0.05} value={ev.reserveSoc}
          onChange={(e) => setEvField("reserveSoc", Number(e.target.value))} />
      </label>

      <div className="row">
        <button className="btn btn-primary" disabled={busy} onClick={build}>
          {busy ? "Считаю…" : "Построить маршрут"}
        </button>
        <button className="btn" disabled={busy} onClick={() => { setSummary(null); setErr(null); onClear(); }}>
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
            <span><b>Итого {fmtMin(summary.driveMin + summary.chargeMin)}</b></span>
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
                  зарядил до {pct(st.socDepart)}% · {st.station.powerKw} кВт ·
                  ~{fmtMin(st.chargeMin)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
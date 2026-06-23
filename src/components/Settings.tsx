import type { EvModel } from "../lib/ev";
import { rangeForSocWindow } from "../lib/ev";

interface Props {
  ev: EvModel;
  onChange: (ev: EvModel) => void;
}

function pct(x: number) {
  return Math.round(x * 100);
}

export default function Settings({ ev, onChange }: Props) {
  const set = (k: keyof EvModel, v: number) => onChange({ ...ev, [k]: v });
  const fullRange = Math.round(rangeForSocWindow(ev, 1, ev.reserveSoc));
  const startRange = Math.round(rangeForSocWindow(ev, ev.startSoc, ev.reserveSoc));

  return (
    <div className="page">
      <h2 className="page-title">Настройки авто</h2>
      <p className="page-sub">Эти параметры используются при построении маршрута.</p>

      <div className="card-block">
        <div className="ev-grid">
          <div className="field">
            <label>Ёмкость батареи, кВт·ч</label>
            <input className="input" type="number" min={10} max={150} value={ev.batteryKwh}
              onChange={(e) => set("batteryKwh", Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Расход, кВт·ч/100км</label>
            <input className="input" type="number" min={8} max={40} step={0.5} value={ev.consumptionKwhPer100}
              onChange={(e) => set("consumptionKwhPer100", Number(e.target.value))} />
          </div>
        </div>
      </div>

      <div className="card-block">
        <label className="range-label">
          Стартовый заряд <b>{pct(ev.startSoc)}%</b>
          <input type="range" min={0.2} max={1} step={0.05} value={ev.startSoc}
            onChange={(e) => set("startSoc", Number(e.target.value))} />
        </label>
        <label className="range-label">
          Заряжать на станции до <b>{pct(ev.targetSoc)}%</b>
          <input type="range" min={0.5} max={1} step={0.05} value={ev.targetSoc}
            onChange={(e) => set("targetSoc", Number(e.target.value))} />
        </label>
        <label className="range-label">
          Неснижаемый резерв <b>{pct(ev.reserveSoc)}%</b>
          <input type="range" min={0} max={0.3} step={0.05} value={ev.reserveSoc}
            onChange={(e) => set("reserveSoc", Number(e.target.value))} />
        </label>
      </div>

      <div className="info-row">
        <div className="info-cell">
          <span className="info-num">{fullRange} км</span>
          <span className="hint">запас на 100%</span>
        </div>
        <div className="info-cell">
          <span className="info-num">{startRange} км</span>
          <span className="hint">на текущем старте</span>
        </div>
      </div>
    </div>
  );
}
import { useMemo, useState } from "react";
import type { Station } from "../types";

interface Props {
  stations: Station[];
  onSelect: (s: Station) => void;
}

export default function StationList({ stations, onSelect }: Props) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return stations;
    return stations.filter(
      (s) =>
        s.name.toLowerCase().includes(t) ||
        s.city.toLowerCase().includes(t) ||
        s.address.toLowerCase().includes(t)
    );
  }, [q, stations]);

  return (
    <div className="list-page">
      <input className="input" placeholder="Поиск станции или города"
        value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="list">
        {filtered.map((s) => (
          <button key={s.id} className="list-item" onClick={() => onSelect(s)}>
            <div className="list-main">
              <span className="list-title">{s.name}</span>
              <span className="hint">{s.city} · {s.powerKw} кВт · {s.network}</span>
            </div>
            <span className={`dot dot-${s.status}`} />
          </button>
        ))}
        {filtered.length === 0 && <p className="hint">Ничего не найдено</p>}
      </div>
    </div>
  );
}
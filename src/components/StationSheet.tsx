import type { Station } from "../types";
import { openNavigator, haptic } from "../lib/telegram";

interface Props {
  station: Station | null;
  onClose: () => void;
  onRouteHere: (s: Station) => void;
}

const STATUS_LABEL: Record<string, string> = {
  available: "Свободна",
  busy: "Занята",
  offline: "Не работает",
};

export default function StationSheet({ station, onClose, onRouteHere }: Props) {
  if (!station) return null;

  const openInNavigator = () => {
    haptic();
    openNavigator(station.lat, station.lng, station.name);
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" />
        <h3>{station.name}</h3>
        <p className="hint">{station.city}, {station.address}</p>

        <div className="badges">
          <span className={`badge badge-${station.status}`}>
            {STATUS_LABEL[station.status]}
          </span>
          <span className="badge">{station.powerKw} кВт</span>
          <span className="badge">{station.pricePerKwh} ₸/кВт·ч</span>
          <span className="badge">{station.network}</span>
        </div>

        <p className="hint">Разъёмы: {station.connectors.join(", ")}</p>

        {}
        <div className="coords">
          📍 {station.lat.toFixed(5)}, {station.lng.toFixed(5)}
        </div>

        <div className="sheet-actions">
          <button className="btn btn-primary" onClick={openInNavigator}>
            Построить маршрут
          </button>
          <button
            className="btn"
            disabled={station.status === "offline"}
            onClick={() => onRouteHere(station)}
          >
            Маршрут в приложении
          </button>
        </div>
      </div>
    </div>
  );
}
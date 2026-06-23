import { useEffect, useState } from "react";
import { initTelegram, setBackButton } from "./lib/telegram";
import { fetchStations } from "./lib/db";
import { geocodeCity } from "./lib/geo";
import { fetchRoadRoute } from "./lib/routing";
import { DEFAULT_EV, type EvModel } from "./lib/ev";
import MapView from "./components/MapView";
import RoutePage, { type RouteData } from "./components/RoutePage";
import StationSheet from "./components/StationSheet";
import StationList from "./components/StationList";
import Settings from "./components/Settings";
import Profile from "./components/Profile";
import { IconMap, IconRoute, IconStations, IconSettings, IconProfile } from "./components/Icons";
import type { Station } from "./types";

type Tab = "map" | "route" | "stations" | "settings" | "profile";

const TABS: { id: Tab; label: string; Icon: typeof IconMap }[] = [
  { id: "map", label: "Карта", Icon: IconMap },
  { id: "route", label: "Маршрут", Icon: IconRoute },
  { id: "stations", label: "Станции", Icon: IconStations },
  { id: "settings", label: "Авто", Icon: IconSettings },
  { id: "profile", label: "Профиль", Icon: IconProfile },
];

const TITLES: Record<Tab, string> = {
  map: "Карта",
  route: "Маршрут",
  stations: "Станции",
  settings: "Настройки",
  profile: "Профиль",
};

export default function App() {
  const [stations, setStations] = useState<Station[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("map");
  const [ev, setEv] = useState<EvModel>(DEFAULT_EV);
  const [selected, setSelected] = useState<Station | null>(null);
  const [route, setRoute] = useState<RouteData | null>(null);

  useEffect(() => {
    initTelegram();
    fetchStations()
      .then(setStations)
      .finally(() => setLoading(false));
  }, []);

  const routeToStation = async (s: Station) => {
    setSelected(null);
    const origin = geocodeCity("Алматы")!;
    const destination = { lat: s.lat, lng: s.lng };
    try {
      const road = await fetchRoadRoute(origin, destination);
      setRoute({ origin, destination, stops: [], geometry: road.geometry });
    } catch {
      setRoute({ origin, destination, stops: [] });
    }
    setTab("map");
  };

  useEffect(() => {
    if (selected) {
      setBackButton(() => setSelected(null));
    } else if (tab !== "map") {
      setBackButton(() => setTab("map"));
    } else {
      setBackButton(null);
    }
  }, [tab, selected]);

  return (
    <div className="app">
      <header className="topbar">
        <span className="brand">⚡ evPoint <span className="tag">прототип</span></span>
        <span className="topbar-title">{TITLES[tab]}</span>
        {loading && <span className="hint">загрузка…</span>}
      </header>

      <main className="content">
        {}
        <div className="map-page" style={{ display: tab === "map" ? "block" : "none" }}>
          <MapView stations={stations} route={route} onSelect={setSelected} />
          {route && (
            <button className="map-fab" onClick={() => setTab("route")}>
              ⚡ Маршрут{route.stops.length ? ` · ${route.stops.length} остановок` : ""}
            </button>
          )}
        </div>

        {tab === "route" && (
          <RoutePage
            stations={stations}
            ev={ev}
            onRoute={setRoute}
            onClear={() => setRoute(null)}
            onShowMap={() => setTab("map")}
            onOpenSettings={() => setTab("settings")}
          />
        )}

        {tab === "stations" && (
          <div className="page">
            <h2 className="page-title">Станции</h2>
            <StationList stations={stations} onSelect={setSelected} />
          </div>
        )}

        {tab === "settings" && <Settings ev={ev} onChange={setEv} />}

        {tab === "profile" && <Profile />}
      </main>

      <StationSheet station={selected} onClose={() => setSelected(null)} onRouteHere={routeToStation} />

      <nav className="tabbar">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>
            <Icon size={22} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
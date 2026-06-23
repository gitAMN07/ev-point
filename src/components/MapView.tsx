import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import type { Station, LatLng } from "../types";

interface RouteData {
  origin: LatLng;
  destination: LatLng;
  stops: Station[];
  geometry?: [number, number][];
}

interface Props {
  stations: Station[];
  route: RouteData | null;
  onSelect: (s: Station) => void;
}

const STATUS_COLOR: Record<string, string> = {
  available: "#2ecc71",
  busy: "#f39c12",
  offline: "#e74c3c",
};

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap",
    },
  },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
};

export default function MapView({ stations, route, onSelect }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);

  useEffect(() => {
    if (!ref.current || mapRef.current) return;
    mapRef.current = new maplibregl.Map({
      container: ref.current,
      style: OSM_STYLE,
      center: [66.9237, 48.0196],
      zoom: 4.2,
      attributionControl: { compact: true },
    });
    mapRef.current.addControl(new maplibregl.NavigationControl(), "top-right");

    const ro = new ResizeObserver(() => mapRef.current?.resize());
    if (ref.current) ro.observe(ref.current);

    return () => {
      ro.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    stations.forEach((s) => {
      const el = document.createElement("div");
      el.style.cssText = `width:16px;height:16px;border-radius:50%;cursor:pointer;
        background:${STATUS_COLOR[s.status]};border:2px solid #fff;
        box-shadow:0 1px 4px rgba(0,0,0,.4)`;
      el.addEventListener("click", () => onSelect(s));
      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([s.lng, s.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [stations, onSelect]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const draw = () => {
      if (map.getLayer("route-line")) map.removeLayer("route-line");
      if (map.getSource("route")) map.removeSource("route");
      if (!route) return;

      const pts: [number, number][] = route.geometry?.length
        ? route.geometry
        : [
            [route.origin.lng, route.origin.lat],
            ...route.stops.map((s) => [s.lng, s.lat] as [number, number]),
            [route.destination.lng, route.destination.lat],
          ];

      map.addSource("route", {
        type: "geojson",
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: pts },
        },
      });
      map.addLayer({
        id: "route-line",
        type: "line",
        source: "route",
        paint: { "line-color": "#3390ec", "line-width": 4 },
      });

      const b = new maplibregl.LngLatBounds();
      pts.forEach((p) => b.extend(p));
      map.fitBounds(b, { padding: 60, maxZoom: 9 });
    };

    if (map.isStyleLoaded()) draw();
    else map.once("load", draw);
  }, [route]);

  return <div ref={ref} style={{ width: "100%", height: "100%" }} />;
}
export type ConnectorType = "Type2" | "CCS2" | "CHAdeMO" | "GBT";

export interface Station {
  id: string;
  name: string;
  lat: number;
  lng: number;
  city: string;
  address: string;
  powerKw: number;
  connectors: ConnectorType[];
  status: "available" | "busy" | "offline";
  pricePerKwh: number;
  network: string;
}

export interface LatLng {
  lat: number;
  lng: number;
}
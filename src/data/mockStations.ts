import type { Station } from "../types";

export const MOCK_STATIONS: Station[] = [
  { id: "alm-1", name: "evPoint Абая", lat: 43.2402, lng: 76.9156, city: "Алматы", address: "пр. Абая, 150", powerKw: 120, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 75, network: "evPoint" },
  { id: "alm-2", name: "Mega Park Charger", lat: 43.2389, lng: 76.8897, city: "Алматы", address: "ул. Макатаева, 127", powerKw: 60, connectors: ["CCS2", "CHAdeMO"], status: "busy", pricePerKwh: 70, network: "QazCharge" },
  { id: "alm-3", name: "Esentai Station", lat: 43.2200, lng: 76.9286, city: "Алматы", address: "пр. Аль-Фараби, 77", powerKw: 150, connectors: ["CCS2", "Type2", "CHAdeMO"], status: "available", pricePerKwh: 85, network: "evPoint" },
  { id: "alm-4", name: "Airport Fast", lat: 43.3521, lng: 77.0405, city: "Алматы", address: "Аэропорт", powerKw: 50, connectors: ["Type2"], status: "offline", pricePerKwh: 65, network: "GreenWay" },

  { id: "ast-1", name: "evPoint Байтерек", lat: 51.1280, lng: 71.4304, city: "Астана", address: "пр. Нуржол, 1", powerKw: 120, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 80, network: "evPoint" },
  { id: "ast-2", name: "Mega Silk Way", lat: 51.0905, lng: 71.4180, city: "Астана", address: "пр. Кабанбай батыра, 62", powerKw: 90, connectors: ["CCS2", "CHAdeMO"], status: "available", pricePerKwh: 78, network: "QazCharge" },
  { id: "ast-3", name: "Highway North", lat: 51.2100, lng: 71.4500, city: "Астана", address: "выезд М-36", powerKw: 60, connectors: ["Type2"], status: "busy", pricePerKwh: 72, network: "GreenWay" },

  { id: "kar-1", name: "evPoint Караганда", lat: 49.8047, lng: 73.1094, city: "Караганда", address: "пр. Бухар Жырау, 50", powerKw: 90, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 70, network: "evPoint" },
  { id: "kar-2", name: "City Mall Charge", lat: 49.8298, lng: 73.0858, city: "Караганда", address: "ул. Гоголя, 40", powerKw: 50, connectors: ["Type2", "GBT"], status: "available", pricePerKwh: 68, network: "QazCharge" },

  { id: "bal-1", name: "Balkhash Highway", lat: 46.8444, lng: 74.9947, city: "Балхаш", address: "трасса А-17", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 74, network: "GreenWay" },

  { id: "shy-1", name: "evPoint Шымкент", lat: 42.3417, lng: 69.5901, city: "Шымкент", address: "пр. Тауке хана, 20", powerKw: 120, connectors: ["CCS2", "Type2", "CHAdeMO"], status: "available", pricePerKwh: 72, network: "evPoint" },
  { id: "shy-2", name: "Shymkent Plaza", lat: 42.3000, lng: 69.6000, city: "Шымкент", address: "ул. Байтурсынова, 8", powerKw: 50, connectors: ["Type2"], status: "busy", pricePerKwh: 69, network: "QazCharge" },

  { id: "tar-1", name: "Taraz Central", lat: 42.9000, lng: 71.3667, city: "Тараз", address: "пр. Абая, 115", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 71, network: "GreenWay" },

  { id: "akt-1", name: "evPoint Актобе", lat: 50.2839, lng: 57.1670, city: "Актобе", address: "пр. Абилкайыр хана, 42", powerKw: 90, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 76, network: "evPoint" },

  { id: "aty-1", name: "Atyrau River Charge", lat: 47.0945, lng: 51.9238, city: "Атырау", address: "пр. Азаттык, 17", powerKw: 60, connectors: ["CCS2", "CHAdeMO"], status: "offline", pricePerKwh: 79, network: "QazCharge" },

  { id: "ukg-1", name: "Oskemen Station", lat: 49.9486, lng: 82.6279, city: "Усть-Каменогорск", address: "ул. Казахстан, 70", powerKw: 50, connectors: ["Type2", "GBT"], status: "available", pricePerKwh: 67, network: "GreenWay" },

  { id: "pav-1", name: "evPoint Павлодар", lat: 52.2873, lng: 76.9674, city: "Павлодар", address: "ул. Лермонтова, 10", powerKw: 90, connectors: ["CCS2", "Type2"], status: "busy", pricePerKwh: 73, network: "evPoint" },

  { id: "kos-1", name: "Kostanay Mall", lat: 53.2144, lng: 63.6246, city: "Костанай", address: "пр. Аль-Фараби, 65", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 70, network: "QazCharge" },

  { id: "sem-1", name: "Semey Bridge", lat: 50.4111, lng: 80.2275, city: "Семей", address: "ул. Абая, 90", powerKw: 50, connectors: ["Type2"], status: "available", pricePerKwh: 66, network: "GreenWay" },

  { id: "hw-mrk", name: "Трасса Мерке", lat: 42.8500, lng: 73.1800, city: "Мерке", address: "трасса A-2, АЗС", powerKw: 90, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 74, network: "evPoint" },
  { id: "hw-kul", name: "Трасса Кулан", lat: 42.9300, lng: 72.3200, city: "Кулан", address: "трасса A-2", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 73, network: "QazCharge" },
  { id: "hw-kor", name: "Трасса Кордай", lat: 43.0500, lng: 74.7100, city: "Кордай", address: "трасса A-2", powerKw: 90, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 75, network: "GreenWay" },

  { id: "hw-kur", name: "Трасса Курты", lat: 44.2500, lng: 75.7000, city: "Курты", address: "трасса A-3", powerKw: 90, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 76, network: "evPoint" },
  { id: "hw-sar", name: "Трасса Сарышаган", lat: 46.1100, lng: 73.6000, city: "Сарышаган", address: "трасса A-17", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 74, network: "GreenWay" },
  { id: "hw-aga", name: "Трасса Агадырь", lat: 48.2500, lng: 72.8800, city: "Агадырь", address: "трасса A-17", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 73, network: "QazCharge" },
  { id: "hw-tem", name: "Темиртау Hub", lat: 50.0547, lng: 72.9644, city: "Темиртау", address: "трасса A-1", powerKw: 120, connectors: ["CCS2", "Type2", "CHAdeMO"], status: "available", pricePerKwh: 72, network: "evPoint" },
  { id: "hw-osa", name: "Трасса Осакаровка", lat: 50.5700, lng: 72.5600, city: "Осакаровка", address: "трасса A-1", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 71, network: "GreenWay" },

  { id: "hw-sar2", name: "Трасса Сарыозек", lat: 44.3600, lng: 77.9700, city: "Сарыозек", address: "трасса A-3", powerKw: 60, connectors: ["CCS2", "Type2"], status: "available", pricePerKwh: 72, network: "QazCharge" },
];
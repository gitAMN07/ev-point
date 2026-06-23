interface TGBackButton {
  show: () => void;
  hide: () => void;
  onClick: (cb: () => void) => void;
  offClick: (cb: () => void) => void;
}

interface TG {
  ready: () => void;
  expand: () => void;
  colorScheme: "light" | "dark";
  themeParams: Record<string, string>;
  viewportStableHeight?: number;
  viewportHeight?: number;
  isExpanded?: boolean;
  initDataUnsafe: { user?: { id: number; first_name: string; last_name?: string; username?: string; photo_url?: string } };
  HapticFeedback?: { impactOccurred: (s: string) => void; notificationOccurred?: (t: string) => void };
  BackButton?: TGBackButton;
  onEvent?: (event: string, cb: () => void) => void;
  offEvent?: (event: string, cb: () => void) => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openLink?: (url: string, options?: { try_instant_view?: boolean }) => void;
}

export function getTG(): TG | null {
  return (window as any).Telegram?.WebApp ?? null;
}

export function isTelegram(): boolean {
  return !!getTG();
}

function applyViewport(tg: TG) {
  const h = tg.viewportStableHeight || tg.viewportHeight;
  if (h) {
    document.documentElement.style.setProperty("--tg-viewport", `${h}px`);
  }
}

function applyTheme(tg: TG) {
  const root = document.documentElement;
  const p = tg.themeParams || {};
  const set = (n: string, v?: string) => v && root.style.setProperty(n, v);
  set("--bg", p.bg_color);
  set("--text", p.text_color);
  set("--hint", p.hint_color);
  set("--secondary", p.secondary_bg_color);
  set("--button", p.button_color);
  set("--button-text", p.button_text_color);
  set("--card", p.secondary_bg_color);
  root.dataset.theme = tg.colorScheme;
  tg.setHeaderColor?.(p.bg_color || (tg.colorScheme === "dark" ? "#17212b" : "#ffffff"));
  tg.setBackgroundColor?.(p.bg_color || (tg.colorScheme === "dark" ? "#17212b" : "#ffffff"));
}

export function initTelegram() {
  const tg = getTG();
  if (!tg) return;
  tg.ready();
  tg.expand();
  applyTheme(tg);
  applyViewport(tg);
  tg.onEvent?.("themeChanged", () => applyTheme(tg));
  tg.onEvent?.("viewportChanged", () => applyViewport(tg));
}

let backHandler: (() => void) | null = null;

export function setBackButton(handler: (() => void) | null) {
  const tg = getTG();
  if (!tg?.BackButton) return;
  if (backHandler) {
    tg.BackButton.offClick(backHandler);
    backHandler = null;
  }
  if (handler) {
    backHandler = handler;
    tg.BackButton.onClick(handler);
    tg.BackButton.show();
  } else {
    tg.BackButton.hide();
  }
}

export function haptic() {
  getTG()?.HapticFeedback?.impactOccurred("medium");
}

export function hapticSuccess() {
  getTG()?.HapticFeedback?.notificationOccurred?.("success");
}

export function openNavigator(lat: number, lng: number, label?: string) {
  const tg = getTG();
  const q = label ? encodeURIComponent(label) : `${lat},${lng}`;
  const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${q}`;
  if (tg?.openLink) {
    tg.openLink(url);
  } else {
    window.open(url, "_blank");
  }
}
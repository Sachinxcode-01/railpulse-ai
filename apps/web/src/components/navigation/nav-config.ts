import { Activity, Camera, Compass, FlaskConical, Home, Layers } from "lucide-react";

export const NAV_ITEMS = [
  {
    href: "/",
    label: "Overview",
    mobileLabel: "Home",
    subtitle: "Network mission & live corridor readiness",
    icon: Home,
  },
  {
    href: "/dashboard",
    label: "Live Radar",
    mobileLabel: "Radar",
    subtitle: "Station & 12-coach crowd intelligence",
    icon: Activity,
  },
  {
    href: "/scanner",
    label: "AI Scanner",
    mobileLabel: "Scanner",
    subtitle: "Doorway photo crowd estimation",
    icon: Camera,
  },
  {
    href: "/network",
    label: "Network Map",
    mobileLabel: "Network",
    subtitle: "GeoJSON corridors, stations & coach layouts",
    icon: Compass,
  },
  {
    href: "/demo",
    label: "Guest Demo",
    mobileLabel: "Demo",
    subtitle: "Isolated simulated 12-coach sandbox",
    icon: FlaskConical,
  },
  {
    href: "/design-system",
    label: "Design System",
    mobileLabel: "System",
    subtitle: "Tokens, primitives & rail telemetry UI",
    icon: Layers,
  },
] as const;

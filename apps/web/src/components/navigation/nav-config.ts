import { Activity, BarChart3, Camera, Compass, FlaskConical, Home, Layers, Lock, Map, Route } from "lucide-react";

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
    href: "/planner",
    label: "Journey Planner",
    mobileLabel: "Planner",
    subtitle: "Crowd-aware routes & interchange comparison",
    icon: Route,
  },
  {
    href: "/scanner",
    label: "AI Scanner",
    mobileLabel: "Scanner",
    subtitle: "Doorway photo crowd estimation",
    icon: Camera,
  },
  {
    href: "/heatmaps",
    label: "Heatmaps",
    mobileLabel: "Heatmaps",
    subtitle: "Geographic & schematic platform congestion",
    icon: Map,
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
  {
    href: "/auth",
    label: "Account & Security",
    mobileLabel: "Account",
    subtitle: "Cognito sign in, privacy & session controls",
    icon: Lock,
  },
  {
    href: "/admin",
    label: "Admin Analytics",
    mobileLabel: "Admin",
    subtitle: "Restricted crowd telemetry & moderation",
    icon: BarChart3,
  },
] as const;

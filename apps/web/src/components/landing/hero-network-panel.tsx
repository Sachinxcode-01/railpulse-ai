"use client";

import { useState } from "react";
import type { RailwayLineId } from "@railpulse/constants";
import { NetworkHeroSvg } from "@/components/animations/network-hero-svg";

export function HeroNetworkPanel() {
  const [activeLine, setActiveLine] = useState<RailwayLineId>("WR");

  return <NetworkHeroSvg activeLine={activeLine} onSelectLine={setActiveLine} />;
}

import { describe, expect, it } from "vitest";
import {
  CORRIDOR_ROUTES,
  buildMumbaiRailGeoJson,
  getCoachConfiguration,
  getIllustrativeDepartures,
  getPlatformZones,
} from "../../packages/constants/src/index";
import {
  CoachConfigurationSchema,
  CorridorRouteSchema,
  IllustrativeDepartureSchema,
  PlatformZoneDefinitionSchema,
} from "../../packages/contracts/src/index";

describe("Phase 06 Railway Network Intelligence", () => {
  it("prioritizes Western Line (WR) as primary corridor and covers CR, HR, TH", () => {
    const wrDown = CORRIDOR_ROUTES.find((r) => r.line === "WR" && r.direction === "DOWN");
    expect(wrDown?.coverageTier).toBe("primary");
    expect(wrDown?.stationCodes).toEqual(["CCG", "DR", "BA", "ADH", "BVI"]);

    for (const route of CORRIDOR_ROUTES) {
      expect(CorridorRouteSchema.safeParse(route).success).toBe(true);
    }
  });

  it("supports 9, 12, and 15 coach layouts with eligible categories", () => {
    for (const length of [9, 12, 15] as const) {
      const config = getCoachConfiguration("WR", length);
      expect(config.coaches).toHaveLength(length);
      expect(config.isIllustrative).toBe(true);
      expect(CoachConfigurationSchema.safeParse(config).success).toBe(true);
      expect(config.coaches.some((c) => c.category === "divyangjan" && c.accessible)).toBe(true);
      expect(config.coaches.some((c) => c.category === "ladies")).toBe(true);
      expect(config.coaches.some((c) => c.category === "first_class")).toBe(true);

      const zones = getPlatformZones(length);
      expect(zones).toHaveLength(length);
      for (const z of zones) {
        expect(PlatformZoneDefinitionSchema.safeParse(z).success).toBe(true);
      }
    }
  });

  it("explicitly labels illustrative departures as simulated schedules", () => {
    const deps = getIllustrativeDepartures("WR", "DR", "DOWN");
    expect(deps.length).toBeGreaterThanOrEqual(3);
    for (const dep of deps) {
      expect(dep.isSimulatedSchedule).toBe(true);
      expect(IllustrativeDepartureSchema.safeParse(dep).success).toBe(true);
    }
  });

  it("builds valid GeoJSON LineString and Point features", () => {
    const all = buildMumbaiRailGeoJson();
    const lines = all.features.filter((f) => f.geometry.type === "LineString");
    const points = all.features.filter((f) => f.geometry.type === "Point");
    expect(lines.length).toBe(4);
    expect(points.length).toBeGreaterThanOrEqual(10);

    const wrOnly = buildMumbaiRailGeoJson("WR");
    expect(wrOnly.features.filter((f) => f.geometry.type === "LineString")).toHaveLength(1);
  });
});

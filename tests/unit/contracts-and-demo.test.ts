import { describe, expect, it } from "vitest";
import {
  CROWD_LEVEL_META,
  DESIGN_TOKENS,
  MUMBAI_STATIONS,
  RAILWAY_LINES,
  scoreToCrowdLevel,
} from "../../packages/constants/src/index";
import { TrainRadarSnapshotSchema } from "../../packages/contracts/src/index";
import { DEMO_TRAIN_SNAPSHOTS } from "../../apps/web/src/features/demo/demo-data";

describe("Mumbai railway constants", () => {
  it("defines all four suburban railway corridors", () => {
    expect(Object.keys(RAILWAY_LINES)).toEqual(["WR", "CR", "HR", "TH"]);
  });

  it("maps density scores to crowd levels accurately", () => {
    expect(scoreToCrowdLevel(null)).toBe("unknown");
    expect(scoreToCrowdLevel(-5)).toBe("unknown");
    expect(scoreToCrowdLevel(20)).toBe("low");
    expect(scoreToCrowdLevel(45)).toBe("moderate");
    expect(scoreToCrowdLevel(75)).toBe("high");
    expect(scoreToCrowdLevel(95)).toBe("severe");
  });

  it("includes Marathi station names and valid coordinates", () => {
    expect(MUMBAI_STATIONS.length).toBeGreaterThanOrEqual(10);
    for (const station of MUMBAI_STATIONS) {
      expect(station.nameMr.length).toBeGreaterThan(0);
      expect(station.lat).toBeGreaterThan(18);
      expect(station.lng).toBeGreaterThan(72);
    }
  });

  it("pairs every crowd level with an accessible short code", () => {
    for (const meta of Object.values(CROWD_LEVEL_META)) {
      expect(meta.shortCode.length).toBeGreaterThanOrEqual(3);
      expect(meta.hex).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it("exports centralized design tokens for colors, spacing, radii, and motion", () => {
    expect(DESIGN_TOKENS.colors.midnight).toBe("#070B14");
    expect(DESIGN_TOKENS.colors.electricCyan).toBe("#22D3EE");
    expect(DESIGN_TOKENS.spacing[4]).toBe("1rem");
    expect(DESIGN_TOKENS.radii.lg).toBe("0.75rem");
    expect(DESIGN_TOKENS.motion.durationFastMs).toBeGreaterThan(0);
  });
});

describe("Guest demo data isolation & contract validation", () => {
  it("validates every demo train snapshot against TrainRadarSnapshotSchema", () => {
    for (const snapshot of DEMO_TRAIN_SNAPSHOTS) {
      const parsed = TrainRadarSnapshotSchema.safeParse(snapshot);
      expect(parsed.success).toBe(true);
      expect(snapshot.isDemoData).toBe(true);
      expect(snapshot.coaches).toHaveLength(12);
      for (const coach of snapshot.coaches) {
        expect(coach.source).toBe("demo_simulation");
      }
    }
  });
});

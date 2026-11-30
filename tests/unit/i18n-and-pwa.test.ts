import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TRANSLATIONS, type SupportedLocale } from "../../apps/web/src/i18n/translations";

describe("Phase 16 Accessibility, Localization, and PWA", () => {
  it("provides complete English, Hindi, and Marathi translations for crowd levels, nav, and safety", () => {
    const locales: SupportedLocale[] = ["en", "hi", "mr"];
    const requiredRoutes = ["/", "/dashboard", "/planner", "/scanner", "/heatmaps", "/demo", "/auth", "/admin"];
    const requiredLevels = ["low", "moderate", "high", "severe", "unknown"] as const;

    for (const locale of locales) {
      const dict = TRANSLATIONS[locale];
      expect(dict.localeLabel.length).toBeGreaterThan(0);
      for (const route of requiredRoutes) {
        expect(dict.nav[route]?.length).toBeGreaterThan(0);
      }
      for (const level of requiredLevels) {
        expect(dict.crowd[level].length).toBeGreaterThan(0);
      }
      expect(dict.safety.yellowLine.length).toBeGreaterThan(0);
      expect(dict.safety.doorwayScope.length).toBeGreaterThan(0);
      expect(dict.workflows.offlineBannerTitle.length).toBeGreaterThan(0);
      expect(dict.workflows.offlineReportGuard.length).toBeGreaterThan(0);
    }
  });

  it("includes a valid installable PWA manifest and existing application icons", () => {
    const publicDir = path.resolve(process.cwd(), "apps/web/public");
    const manifestPath = path.join(publicDir, "manifest.webmanifest");
    expect(existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      name: string;
      short_name: string;
      start_url: string;
      display: string;
      icons: Array<{ src: string; sizes: string }>;
    };

    expect(manifest.name).toContain("RailPulse");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/dashboard");
    expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

    for (const icon of manifest.icons) {
      const iconFile = path.join(publicDir, icon.src.replace(/^\//, ""));
      expect(existsSync(iconFile)).toBe(true);
    }
  });

  it("never caches live crowd observations, auth, or admin endpoints in the service worker", () => {
    const swPath = path.resolve(process.cwd(), "apps/web/public/sw.js");
    expect(existsSync(swPath)).toBe(true);
    const swContent = readFileSync(swPath, "utf8");

    expect(swContent).toContain("isLiveOrSensitivePath");
    expect(swContent).toContain("/v1/reports");
    expect(swContent).toContain("/v1/auth");
    expect(swContent).toContain("/v1/admin");
    expect(swContent).toContain("/coaches");
    expect(swContent).toContain("/heatmap");
    expect(swContent).toContain("/predictions");
  });
});

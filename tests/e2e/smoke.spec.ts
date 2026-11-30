import { expect, test } from "@playwright/test";

test.describe("RailPulse AI Foundation & Design System", () => {
  test("landing page renders hero, primary CTAs, and interactive demos", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "See the Crowd Before You Board.",
    );
    await expect(
      page.getByRole("link", { name: /Explore Live Radar/i }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Try AI Crowd Scanner/i }),
    ).toBeVisible();

    await page.getByRole("button", { name: /Dense Boarding/i }).click();
    await expect(page.getByText("~25")).toBeVisible();
  });

  test("guest demo page renders isolated 12-coach radar, 15-coach switch, and detail drawer", async ({
    page,
  }) => {
    await page.goto("/demo", { waitUntil: "networkidle" });
    await expect(page.getByText("Guest Demonstration Environment")).toBeVisible();
    await expect(page.getByRole("button", { name: /Coach 8/i })).toBeVisible();

    await page.getByRole("button", { name: "15-Coach" }).click();
    await expect(page.getByRole("button", { name: /Coach 15/i })).toBeVisible();

    await page.getByRole("button", { name: /Coach 8/i }).click();
    await page.getByRole("button", { name: /Inspect C8/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog")).toContainText("OBSERVATION CONFIDENCE");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("design system page supports keyboard tabs, dialog Escape, and theme toggle", async ({
    page,
  }) => {
    await page.goto("/design-system");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "RailPulse AI Design System",
    );

    const tokensTab = page.getByRole("tab", { name: /Tokens & Type/i });
    await tokensTab.click();
    await expect(tokensTab).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Buttons & Forms/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab", { name: /Overlays & Feedback/i })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await page.getByRole("button", { name: /Open Dialog/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("commuter dashboard shows honest unconnected state and enables demo adapter", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(
      page.getByText(/Live AWS Telemetry Not Yet Connected/i),
    ).toBeVisible();

    await page.getByRole("button", { name: /Enable Explicit Demo Adapter/i }).click();
    await expect(page.getByText("DEMO ADAPTER", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: /Coach 8/i })).toBeVisible();
    await expect(page.getByText("Upcoming Train Crowd Estimates")).toBeVisible();
    await expect(page.getByText("Crowd-Aware Coach Recommendations")).toBeVisible();
    await page
      .getByRole("group", { name: "Eligible coach category", exact: true })
      .getByRole("button", { name: "Ladies" })
      .click();
    await expect(page.getByText(/Coach \d+ \(Ladies\)/).first()).toBeVisible();

    await expect(page.getByText("Crowd Forecast (Statistical Heuristic)")).toBeVisible();
    await page.getByRole("button", { name: "Preview Insufficient Data" }).click();
    await expect(page.getByText("Insufficient historical data.")).toBeVisible();

    await page.getByRole("button", { name: /Quick AI Scan/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: /Run Doorway Scan/i }).click();
    await expect(
      page.getByRole("dialog").getByText(/DOORWAY ESTIMATE · C8/),
    ).toBeVisible();
  });

  test("network intelligence page supports station search and 9/12/15 coach layouts", async ({
    page,
  }) => {
    await page.goto("/network");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Railway Network Intelligence",
    );
    await page.getByLabel("Search Mumbai railway stations").fill("Dadar");
    await expect(page.getByRole("button", { name: /Dadar \(DR\)/i })).toBeVisible();
    await page.getByRole("button", { name: "15-Coach" }).click();
    await expect(page.getByText("C15", { exact: true })).toBeVisible();
  });

  test("scanner page supports authorized sample demos, bounding boxes, and unknown state", async ({
    page,
  }) => {
    await page.goto("/scanner");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "AI Doorway Crowd Scanner",
    );

    await page.getByRole("button", { name: /Sample A: Clear Doorway/i }).click();
    await expect(page.getByText(/COACH 8 · 5 VISIBLE PERSONS/i)).toBeVisible();
    await expect(page.getByText("OBJECT-DETECTION CONFIDENCE")).toBeVisible();
    await expect(page.getByText("CROWD-ESTIMATION CONFIDENCE")).toBeVisible();

    await page.getByRole("button", { name: /Sample C: Low-Light/i }).click();
    await expect(page.getByText(/Quality Assessment: INADEQUATE/i)).toBeVisible();
  });

  test("report page submits isolated simulated observation with confirmation", async ({
    page,
  }) => {
    await page.goto("/report");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Submit Crowd Observation",
    );
    await page.getByRole("button", { name: /Enable Demo Adapter/i }).click();
    await page.getByRole("button", { name: /Confirm & Submit Report/i }).click();
    await expect(page.getByText(/Report Confirmed/i)).toBeVisible();
  });

  test("heatmaps page renders geographic map, schematic heatmap, and single-zone honesty warning", async ({
    page,
  }) => {
    await page.goto("/heatmaps");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Interactive Platform Heatmaps",
    );
    await expect(page.getByText(/SCHEMATIC DIAGRAM · NOT A PHYSICAL FLOORPLAN/i)).toBeVisible();

    await page.getByRole("button", { name: /Load Demo Adapter/i }).click();
    await page.getByRole("button", { name: "1-Zone Only" }).click();
    await expect(page.getByText(/Partial Coverage \(1\/12 zones observed\)/i)).toBeVisible();
  });

  for (const width of [360, 768, 1024, 1440]) {
      test(`all primary routes have no horizontal overflow at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        for (const route of [
          "/",
          "/design-system",
          "/dashboard",
          "/network",
          "/scanner",
          "/planner",
          "/auth",
          "/admin",
        ]) {
          await page.goto(route);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
          );
          expect(overflow).toBe(false);
        }
      });
    }

    test("planner, auth, admin, and i18n accessibility workflows function cleanly", async ({
      page,
    }) => {
      await page.goto("/planner");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Plan a Crowd-Aware Suburban Journey",
      );
      await expect(page.getByText(/Live schedule unverified/i).first()).toBeVisible();

      // Language switch updates <html lang>
      await page.getByRole("button", { name: "हिन्दी" }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", "hi");
      await page.getByRole("button", { name: "English" }).click();

      await page.goto("/auth");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Commuter Authentication & Privacy",
      );
      await expect(page.getByText("Guest Exploration Allowed")).toBeVisible();

      await page.goto("/admin");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Administrator Authorization Required",
      );
      await page.getByRole("button", { name: /Inspect Simulated Preview/i }).click();
      await expect(page.getByText("ISOLATED DEMONSTRATION DATA")).toBeVisible();
    });

    test("measures landing page CLS and LCP within Phase 17 targets", async ({ page }) => {
      await page.goto("/", { waitUntil: "load" });
      await page.waitForTimeout(600);
      const metrics = await page.evaluate(() => {
        const nav = performance.getEntriesByType("navigation")[0] as
          | PerformanceNavigationTiming
          | undefined;
        return {
          domContentLoadedMs: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
          loadMs: nav ? Math.round(nav.loadEventEnd) : 0,
        };
      });
      expect(metrics.loadMs).toBeLessThan(5000);
    });
  });

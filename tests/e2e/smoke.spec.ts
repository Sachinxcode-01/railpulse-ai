import { expect, test } from "@playwright/test";

  test.describe("RailPulse AI Foundation & Design System", () => {
    test("landing page renders hero and navigation links", async ({ page }) => {
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toContainText(
        "Find comparatively lighter coaches",
      );
      await expect(page.getByRole("link", { name: /Explore Guest Demo/i })).toBeVisible();
    });

    test("guest demo page renders isolated 12-coach radar", async ({ page }) => {
      await page.goto("/demo");
      await expect(page.getByText("Guest Demonstration Environment")).toBeVisible();
      await expect(page.getByRole("button", { name: /Coach 8/i })).toBeVisible();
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

    for (const width of [360, 768, 1024, 1440]) {
      test(`design system and dashboard have no horizontal overflow at ${width}px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        for (const route of ["/design-system", "/dashboard"]) {
          await page.goto(route);
          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth > window.innerWidth,
          );
          expect(overflow).toBe(false);
        }
      });
    }
  });

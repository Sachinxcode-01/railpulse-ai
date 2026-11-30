import { expect, test } from "@playwright/test";

test.describe("RailPulse AI Foundation Smoke", () => {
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
});

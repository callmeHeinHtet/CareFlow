import { expect, test } from "@playwright/test";

test("visitors can explore the six stations without leaving sign-in", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/sign-in");
  const tour = page.getByRole("region", { name: "Follow a sample visit" });
  await expect(tour.locator(".map-pin")).toHaveCount(6);
  await page.getByLabel("Work email").fill("visitor@example.test");
  await tour.getByRole("button", { name: "Previous stop" }).click();
  await expect(tour.getByRole("heading")).toContainText("Discharge");
  await page.setViewportSize({ width: 360, height: 780 });
  await tour.getByRole("button", { name: "Next stop" }).click();
  await expect(tour.getByRole("heading")).toContainText("Reception");
  const pharmacy = tour.getByRole("button", { name: /Stop 4/ });
  await pharmacy.focus();
  await page.keyboard.press("Enter");
  await expect(pharmacy).toHaveAttribute("aria-pressed", "true");
  await expect(tour.getByRole("heading")).toContainText("Pharmacy");
  await page.getByRole("button", { name: "Sign-in help" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByLabel("Work email")).toHaveValue("visitor@example.test");
  await expect(page).toHaveURL(/\/sign-in$/);
  expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
});

import { expect, test } from "@playwright/test";

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || "admin@voyago.demo";
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || "Admin123!";

test.describe("Authenticated booking & admin console flows", () => {
  test("admin can sign in, inspect overview, and open/close destination drawer", async ({
    page,
  }) => {
    await page.goto("/login?redirect=/admin");

    await page.locator('input[name="email"]').fill(ADMIN_EMAIL);
    await page.locator('input[name="password"]').fill(ADMIN_PASSWORD);
    await page.getByRole("button", { name: /^Sign in$/i }).click();

    await expect(page).toHaveURL((url) => url.pathname === "/admin");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Operations overview/i,
    );

    await page.getByRole("link", { name: /Destinations/i }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/admin/destinations");

    await page.getByRole("button", { name: /Add destination/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();

    await page.getByRole("button", { name: /Close/i }).click();
    await expect(dialog).toBeHidden();
  });
});

import { expect, test } from "@playwright/test";

test.describe("Auth routes & animated password toggle", () => {
  test("protected routes redirect guests to login with redirect param", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?redirect=%2Fdashboard/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/login\?redirect=%2Fadmin/);
  });

  test("login password input toggles visibility and aria-pressed", async ({
    page,
  }) => {
    await page.goto("/login");

    const input = page.locator('input[name="password"]');
    const toggle = page.getByRole("button", { name: /Show password/i });

    await expect(input).toHaveAttribute("type", "password");
    await expect(toggle).toHaveAttribute("aria-pressed", "false");

    await toggle.click();
    await expect(input).toHaveAttribute("type", "text");
    await expect(
      page.getByRole("button", { name: /Hide password/i }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("register page has independent toggles for both password fields", async ({
    page,
  }) => {
    await page.goto("/register");

    const pwd = page.locator('input[name="password"]');
    const confirm = page.locator('input[name="password-confirm"]');
    const toggles = page.getByRole("button", { name: /Show password/i });

    await expect(toggles).toHaveCount(2);
    await toggles.first().click();

    await expect(pwd).toHaveAttribute("type", "text");
    await expect(confirm).toHaveAttribute("type", "password");
  });
});

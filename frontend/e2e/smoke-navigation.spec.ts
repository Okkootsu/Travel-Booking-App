import { expect, test } from "@playwright/test";

test.describe("Smoke navigation & localization", () => {
  test("homepage loads and switches EN/TR language cleanly", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Stays and flights worth booking/i,
    );

    const trButton = page.getByRole("button", { name: "TR", exact: true });
    await trButton.click();
    await expect(trButton).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Rezerve etmeye değer konaklama ve uçuşlar/i,
    );

    const enButton = page.getByRole("button", { name: "EN", exact: true });
    await enButton.click();
    await expect(enButton).toHaveAttribute("aria-pressed", "true");
  });

  test("navigates between stays and flights search pages", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /Flights/i }).first().click();
    await expect(page).toHaveURL(/\/flights/);

    await page.getByRole("link", { name: /Stays/i }).first().click();
    await expect(page).toHaveURL(/\/hotels/);
  });
});

import { expect, test } from "@playwright/test";

function futureDate(daysAhead: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

test.describe("Hotel search & amenity prioritization", () => {
  test("highlights selected amenity filter on cards and renders non-clickable overflow text", async ({
    page,
  }) => {
    const checkIn = futureDate(20);
    const checkOut = futureDate(23);

    await page.goto(
      `/hotels?destination=istanbul&checkIn=${checkIn}&checkOut=${checkOut}&adults=2&rooms=1`,
    );

    const poolButton = page.getByRole("button", { name: /^Pool$/i });
    await poolButton.click();
    await expect(page).toHaveURL(/amenityCodes=swimming-pool/);

    // Verify at least one card renders when backend is seeded
    const firstCard = page.locator("a[href^='/hotels/']").first();
    await expect(firstCard).toBeVisible();
    await expect(firstCard).toContainText(/Swimming Pool/i);

    // Ensure overflow label, if present, is plain text (not a button)
    await expect(
      firstCard.getByRole("button", { name: /\+\d+\s+more/i }),
    ).toHaveCount(0);
  });
});

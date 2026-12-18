import { expect, type Page, test } from "@playwright/test";
import { creatorPage, DEV } from "./screens";
import { makeDueNow, newAddress, onlyEnrollment, signInContext } from "./session";

// The day's review (roadmap 4): a question already answered comes back on Inicio when its day
// arrives, and is answered again in the player without moving the route's progress.

test.use({ locale: "es-ES" });

const INICIO = /\/inicio/;

/** Signs a new person in and enrolls them in the open route; their address and enrollment. */
async function enrolled(page: Page, who: string) {
  const email = newAddress(who);
  await signInContext(page.context(), email);
  await page.goto(`${creatorPage("mariana-ortega")}/portugues-para-viajar`);
  await page.getByRole("link", { name: "Empezar gratis" }).click();
  await page.getByRole("main").getByRole("link", { name: "Seguir", exact: true }).first().waitFor();
  return { email, enrollment: await onlyEnrollment(page) };
}

test("with nothing due, Inicio shows no review and the page says so", async ({ page }) => {
  const { enrollment } = await enrolled(page, "review-empty");
  await page.goto(`${DEV}/inicio`);
  await expect(page.locator("#my-all")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Repaso de hoy" })).toHaveCount(0);
  await page.goto(`${DEV}/repaso/${enrollment}`);
  await expect(page.getByText("Nada que repasar hoy")).toBeVisible();
});

test("an answered question comes back on Inicio and is reviewed in the player", async ({
  page,
}) => {
  const { email, enrollment } = await enrolled(page, "review-due");
  await page.setViewportSize({ width: 1280, height: 860 });
  await page.goto(`${DEV}/mis-rutas/${enrollment}/tema/1`);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByText("Por lo más difícil.").click();
  await page.getByRole("button", { name: "Comprobar" }).click();
  await expect(page.getByRole("button", { name: "Entender por qué" })).toBeVisible();
  makeDueNow(email);
  await page.goto(`${DEV}/inicio`);
  const card = page.locator("section", {
    has: page.getByRole("heading", { name: "Repaso de hoy" }),
  });
  await expect(card).toContainText("1 pregunta que ya respondiste vuelve hoy");
  await card.getByRole("link", { name: "Repasar" }).click();
  await expect(page).toHaveURL(new RegExp(`/repaso/${enrollment}$`));
  await expect(page.getByRole("progressbar")).toHaveAccessibleName("0 / 1");
  // Wrong again, then right: the review grades like the lesson and lets one correct.
  await page.getByText("Por lo más difícil.").click();
  await page.getByRole("button", { name: "Comprobar" }).click();
  await page.getByRole("button", { name: "Corregir" }).click();
  await page.getByText("Por lo que vas a usar mañana.").click();
  await page.getByRole("button", { name: "Comprobar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByRole("heading", { name: "Repaso hecho" })).toBeVisible();
  await page.getByRole("link", { name: "Volver a Inicio" }).click();
  await expect(page).toHaveURL(INICIO);
});

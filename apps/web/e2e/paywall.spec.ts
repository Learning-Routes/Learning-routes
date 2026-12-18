import { expect, test } from "@playwright/test";
import { creatorPage, DEV } from "./screens";
import { grantPlus, newAddress, onlyEnrollment, sellRoute, signInContext } from "./session";

// The paywall, as English Unlimited sells: the first four modules open to everyone, the fifth on
// only with Plus. Polar is not reachable here, so the offers are absent and the page says so; the
// grant stands in for Polar's webhook.

test.use({ locale: "es-ES" });
test.describe.configure({ mode: "serial" });

const ROUTE = "calculo-sin-miedo";
// Its modules have 8, 7, 7 and 7 lessons: topic 29 ends the fourth, topic 30 opens the fifth.
const LAST_FREE = 29;
const FIRST_PAID = 30;

test.beforeAll(() => sellRoute(ROUTE, true));
test.afterAll(() => sellRoute(ROUTE, false));

test("the fifth module asks for Plus, and Plus opens it with more time for the tutor", async ({
  page,
}) => {
  const email = newAddress("paywall");
  await signInContext(page.context(), email);
  await page.goto(`${creatorPage("profe-tomas")}/${ROUTE}`);
  await page.getByRole("link", { name: "Empezar gratis" }).click();
  await page.getByRole("main").getByRole("link", { name: "Seguir", exact: true }).first().waitFor();
  const enrollment = await onlyEnrollment(page);
  const topic = (n: number) => `${DEV}/mis-rutas/${enrollment}/tema/${n}`;
  const tutorNote = page.getByRole("complementary", { name: "Tu tutor" }).locator(".t-note");
  await page.setViewportSize({ width: 1280, height: 860 });

  await page.goto(topic(LAST_FREE));
  await expect(page.getByRole("heading", { name: "Sigue con la ruta completa" })).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toBeVisible();
  await expect(tutorNote).toHaveText("10 preguntas al día");

  await page.goto(topic(FIRST_PAID));
  await expect(page.getByRole("heading", { name: "Sigue con la ruta completa" })).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
  await expect(page.getByText("El pago no está disponible ahora mismo.")).toBeVisible();

  // The server itself keeps the locked topic closed, whatever the page asks for.
  const refused = await page.evaluate(async (id) => {
    const answer = await fetch("/api/a/lesson.play", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ enrollmentId: id, topic: 30 }),
    });
    return (await answer.json()) as { output?: { locked?: boolean; beats?: unknown[] } };
  }, enrollment);
  expect(refused.output?.locked).toBe(true);
  expect(refused.output?.beats ?? []).toHaveLength(0);

  grantPlus(email);
  await page.goto(topic(FIRST_PAID));
  await expect(page.getByRole("heading", { name: "Sigue con la ruta completa" })).toHaveCount(0);
  await expect(page.getByRole("progressbar")).toBeVisible();
  // Plus also gives more time with the tutor, as the offer says.
  await expect(tutorNote).toHaveText("30 preguntas al día");
});

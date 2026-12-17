import { expect, type Page, test } from "@playwright/test";
import { creatorPage, DEV } from "./screens";
import { newAddress, signInContext } from "./session";

// A topic's address (Platform STEP 25): the route's own, and only for whoever is enrolled in it.

const TOPIC_ONE = /\/aprender\/1$/;

test.use({ locale: "es-ES" });

async function onTheFirstTopic(page: Page) {
  await signInContext(page.context(), newAddress("lee"));
  await page.goto(`${creatorPage("mariana-ortega")}/portugues-para-viajar`);
  await page.getByRole("link", { name: "Empezar gratis" }).click();
  await page.getByRole("main").getByRole("link", { name: "Seguir", exact: true }).first().click();
  await page.locator(".player .p-content").waitFor();
}

test("a topic past the end does not exist, and someone not enrolled lands on the route's page", async ({
  page,
  browser,
}) => {
  await onTheFirstTopic(page);
  const mine = page.url();
  expect((await page.goto(mine.replace(TOPIC_ONE, "/aprender/9999")))?.status()).toBe(404);

  const stranger = await browser.newContext();
  const theirs = await stranger.newPage();
  await signInContext(stranger, newAddress("ajena"));
  await theirs.goto(mine);
  await expect(theirs).toHaveURL(`${creatorPage("mariana-ortega")}/portugues-para-viajar`);
  await stranger.close();
});

test("the player reads in its own face, loaded, not a fallback", async ({ page }) => {
  await onTheFirstTopic(page);
  await expect
    .poll(() =>
      page.evaluate(() =>
        [...document.fonts].some(
          (face) => face.family.replace(/["']/g, "") === "Newsreader" && face.status === "loaded",
        ),
      ),
    )
    .toBe(true);
});

test("with no space yet, connecting an assistant offers two ways forward", async ({ page }) => {
  await signInContext(page.context(), newAddress("sin-espacio"));
  await page.goto(`${DEV}/creador/conecta`);
  await expect(page.getByRole("link", { name: "Quiero enseñar" })).toHaveAttribute(
    "href",
    "/ser-creador",
  );
  await expect(page.getByRole("link", { name: "Volver a Mis rutas" })).toHaveAttribute(
    "href",
    "/mis-rutas",
  );
});

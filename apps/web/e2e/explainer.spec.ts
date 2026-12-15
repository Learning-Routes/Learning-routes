import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { openReading } from "./reading";
import { creatorHost } from "./screens";
import { newAddress, signInContext } from "./session";

// An explainer in a topic (Platform STEP 24): the page draws the video in time with its voice,
// stops at the end of each chapter for its question, and without JavaScript is still a transcript
// with every question. The seeded route's first topic carries "Hello y goodbye". The chapters go in
// order: a chapter opens on a right answer to the one before, and nothing is skipped ahead of what
// was heard, so the tests move the page's clock to reach a question instead of dragging the bar.

test.use({ locale: "es-ES" });

const QUESTION = /Llegas a una fiesta/;
const AT_THE_START = /^0:00 /;
const CONTINUE = /Continuar/;
const FIRST_CHAPTER = /Saludar según la hora/;
const SECOND_CHAPTER = /Presentarte/;
const THIRD_CHAPTER = /Despedirte/;
const BACK = /Retroceder/;
const CAPTIONS = /Subtítulos/;

async function onTheExplainer(page: Page) {
  await page.clock.install();
  await signInContext(page.context(), newAddress("xp"));
  await page.goto(`${creatorHost("mariana-ortega")}/portugues-para-el-trabajo`);
  await page.getByRole("link", { name: "Empezar gratis" }).click();
  await openReading(page);
  await page.locator(".xp-player").waitFor();
}

const range = (page: Page) => page.getByRole("slider", { name: "Posición en el capítulo" });

async function toTheQuestion(page: Page) {
  await page.getByRole("button", { name: "Reproducir" }).click();
  await page.clock.fastForward("03:00");
  await expect(page.getByRole("heading", { name: QUESTION })).toBeFocused();
}

test("plays in time with its words, with captions and the chapters beside it", async ({ page }) => {
  await onTheExplainer(page);
  await expect(page.getByText("Saludar en inglés").first()).toBeVisible();
  await page.getByRole("button", { name: "Reproducir" }).click();
  await expect(page.getByRole("button", { name: "Pausar" })).toBeVisible();
  await expect(page.locator(".xp-caption")).toContainText("En este capítulo");
  await expect(page.locator(".xp-time")).not.toHaveText(AT_THE_START, { timeout: 4000 });
  await expect(page.getByRole("navigation", { name: "Capítulos" }).getByRole("button")).toHaveCount(
    4,
  );
});

test("stops for the chapter's question: a wrong answer explains, a right one opens the next chapter", async ({
  page,
}) => {
  await onTheExplainer(page);
  await toTheQuestion(page);
  await page.getByRole("button", { name: "Good night!" }).click();
  await expect(page.getByText("Todavía no.")).toBeVisible();
  await page.getByRole("button", { name: "Intentar de nuevo" }).click();
  await page.getByRole("button", { name: "Good evening!" }).click();
  await expect(page.getByText("Correcto.")).toBeVisible();
  await page.getByRole("button", { name: "Siguiente capítulo" }).click();
  await expect(page.getByRole("button", { name: SECOND_CHAPTER })).toHaveAttribute(
    "aria-current",
    "step",
  );
  await expect(page.getByRole("button", { name: "Pausar" })).toBeVisible();
});

test("goes in order: a closed chapter, a bar that does not skip ahead, brackets that stay", async ({
  page,
}) => {
  await onTheExplainer(page);
  await expect(page.getByRole("button", { name: SECOND_CHAPTER })).toBeDisabled();
  const slider = range(page);
  await slider.fill(String(Number(await slider.getAttribute("max")) - 5));
  await expect(page.locator(".xp-time")).toHaveText(AT_THE_START);
  await page.getByRole("button", { name: "Reproducir" }).focus();
  await page.keyboard.press("]");
  await expect(page.getByRole("button", { name: FIRST_CHAPTER })).toHaveAttribute(
    "aria-current",
    "step",
  );
  await page.getByRole("button", { name: BACK }).focus();
  await page.keyboard.press("c");
  await expect(page.getByRole("button", { name: CAPTIONS })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("keeps the place and what was passed where the learner left it", async ({ page }) => {
  await onTheExplainer(page);
  await toTheQuestion(page);
  await page.getByRole("button", { name: "Good evening!" }).click();
  await page.getByRole("button", { name: "Siguiente capítulo" }).click();
  await page.reload();
  await page.locator(".xp-player").waitFor();
  await expect(page.getByRole("button", { name: SECOND_CHAPTER })).toHaveAttribute(
    "aria-current",
    "step",
  );
  await expect(page.getByRole("button", { name: FIRST_CHAPTER })).toBeEnabled();
  await expect(page.getByRole("button", { name: THIRD_CHAPTER })).toBeDisabled();
});

test("moves nothing under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await onTheExplainer(page);
  await page.getByRole("button", { name: "Reproducir" }).click();
  const moving = await page
    .locator(".xp-scene")
    .evaluate((scene) => getComputedStyle(scene).animationName);
  expect(moving).toBe("none");
});

test("without its scripts, the topic still holds every word and question", async ({ page }) => {
  await onTheExplainer(page);
  await page.context().route("**/*.js", (route) => route.abort());
  await page.reload();
  await expect(page.locator(".xp-poster")).toContainText("4 capítulos");
  await page.getByText("Transcripción").click();
  await expect(page.getByText("Llegas a una fiesta a las nueve de la noche.")).toBeVisible();
  await expect(page.getByText("Capítulo 4. Todo junto")).toBeVisible();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`has no serious violation while playing and while asking, ${colorScheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await onTheExplainer(page);
    const serious = async () =>
      (await new AxeBuilder({ page }).include(".xp").analyze()).violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      );
    expect(await serious()).toEqual([]);
    await toTheQuestion(page);
    await page.getByRole("button", { name: "Good night!" }).click();
    expect(await serious()).toEqual([]);
  });
}

test("in the student's player, the topic goes on only once the whole video was heard", async ({
  page,
}) => {
  await onTheExplainer(page);
  const enrollment = new URL(page.url()).pathname.split("/")[2];
  await page.goto(new URL(`/mis-rutas/${enrollment}/tema/1`, page.url()).href);
  await page.locator(".player .p-content").waitFor();
  await page.locator(".p-primary").click();
  await page.getByText("Por lo que vas a usar mañana.").click();
  await page.locator(".p-primary").click();
  await page.getByRole("button", { name: CONTINUE }).first().click();
  await page.locator(".p-content .xp-player").waitFor();
  await expect(page.getByText("Termina el video para seguir")).toBeVisible();
  await expect(page.locator(".p-primary")).toBeDisabled();
  const rights = [
    "Good evening!",
    "Nice to meet you too.",
    "See you tomorrow!",
    "Good morning, luego Nice to meet you, luego See you later",
  ];
  for (const [index, right] of rights.entries()) {
    if (index === 0) {
      await page.getByRole("button", { name: "Reproducir" }).click();
    }
    await page.clock.fastForward("03:00");
    await page.getByRole("button", { name: right }).click();
    if (index < rights.length - 1) {
      await page.getByRole("button", { name: "Siguiente capítulo" }).click();
    }
  }
  await expect(page.locator(".p-primary")).toBeEnabled();
});

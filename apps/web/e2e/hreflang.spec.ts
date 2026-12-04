import { expect, test } from "@playwright/test";

const ALTERNATE = /<link rel="alternate" hrefLang="([^"]+)" href="([^"]+)"\/?>/g;
const LINES = {
  es: "Aprende con quien mejor lo enseña.",
  en: "Learn from those who teach it best.",
  pt: "Aprenda com quem melhor ensina.",
  fr: "Apprenez avec qui l&#x27;enseigne le mieux.",
  it: "Impara da chi lo insegna meglio.",
} as const;

for (const [locale, line] of Object.entries(LINES)) {
  test(`/${locale} is the storefront home in its language, linked to every other one`, async ({
    request,
    baseURL,
  }) => {
    const response = await request.get(`/${locale}`);
    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).toContain(`<html lang="${locale}"`);
    expect(html).toContain(line);

    // Reciprocal: every page lists the same set, itself included, by full URL.
    const links = [...html.matchAll(ALTERNATE)].map(([, lang, href]) => [lang, href]);
    expect(links).toEqual([
      ...Object.keys(LINES).map((l) => [l, `${baseURL}/${l}`]),
      ["x-default", `${baseURL}/`],
    ]);
  });
}

test("a segment that is not a locale has no page and no alternate link", async ({ request }) => {
  const response = await request.get("/xx");
  expect(response.status()).toBe(404);
  expect(await response.text()).not.toContain('rel="alternate"');
});

test("x-default sends people to the page in their language", async ({ request }) => {
  const sentTo = async (path: string, language: string) => {
    const response = await request.get(path, {
      maxRedirects: 0,
      headers: { "accept-language": language },
    });
    expect(response.status()).toBe(302);
    // Each visitor's own answer: no cache may hand it to the next one.
    expect(response.headers()["cache-control"]).toContain("no-store");
    return response.headers().location;
  };
  expect(await sentTo("/", "es-ES,es;q=0.9")).toBe("/es");
  expect(await sentTo("/", "pt-BR,pt;q=0.9,en;q=0.5")).toBe("/pt");
  expect(await sentTo("/explorar", "fr-FR")).toBe("/fr/explorar");
});

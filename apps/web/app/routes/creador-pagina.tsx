import { BRAND, isLocale } from "@learning-routes/core/locales";
import type { LocalizedText } from "@learning-routes/core/localized-text";
import { data, Form, redirect } from "react-router";
import { isFromTheApp, runApiAction } from "../app-api.server";
import { AppHeader } from "../app-pages/app-header";
import "../app-pages/app-pages.css";
import { usePageWords } from "../page-words";
import { localeAndWords } from "../page-words.server";
import { withLocale } from "../storefront/words";
import { Button } from "../ui/button";
import { Notice, TextLink } from "../ui/parts";
import { Rising } from "../ui/rising";
import { TextField } from "../ui/text-field";
import type { Route } from "./+types/creador-pagina";

// "Editar tu página" (Platform STEP 8 §4). Owners only, and the API checks: name, line, bio and the
// colour of their actions, which core checks against white.

interface Page {
  name: LocalizedText;
  tagline: LocalizedText | null;
  bio: LocalizedText | null;
  brandColor: string | null;
  defaultLocale: string;
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const spaceId = new URL(request.url).searchParams.get("espacio") ?? "";
  const answer = await runApiAction<Page>(context, request, "space.get", { spaceId });
  if (answer.status === 401) {
    throw redirect("/sign-in");
  }
  if (!answer.body?.output) {
    throw data(null, { status: 404 });
  }
  return {
    page: answer.body.output,
    spaceId,
    ...localeAndWords(request, "creatorHub", "creatorPage"),
  };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData }: Route.MetaArgs) {
  // No words when the loader failed: the page is titled with the name alone.
  const part = loaderData?.pageWords?.creatorPage.editTitle;
  return [{ title: part ? `${part} · ${BRAND}` : BRAND }, { name: "robots", content: "noindex" }];
}

export async function action({ request, context }: Route.ActionArgs) {
  if (!isFromTheApp(request, context)) {
    throw data(null, { status: 404 });
  }
  const form = await request.formData();
  const field = (name: string) => String(form.get(name) ?? "").trim();
  const locale = field("pageLocale");
  if (!isLocale(locale)) {
    throw data(null, { status: 400 });
  }
  const spaceId = field("spaceId");
  // The form edits one language. What the page says in the others stays as it was.
  const was = (await runApiAction<Page>(context, request, "space.get", { spaceId })).body?.output;
  const answer = await runApiAction<unknown>(context, request, "space.update", {
    spaceId,
    ...(field("name") ? { name: withLocale(was?.name, locale, field("name")) } : {}),
    tagline: withLocale(was?.tagline, locale, field("tagline")),
    bio: withLocale(was?.bio, locale, field("bio")),
    brandColor: field("brandColor") || null,
  });
  return {
    saved: answer.body?.ok === true,
    message: (answer.body as { message?: string } | null)?.message ?? null,
  };
}

export default function CreadorPagina({ loaderData, actionData }: Route.ComponentProps) {
  const { page, spaceId, locale } = loaderData;
  const words = { ...usePageWords("creatorHub"), ...usePageWords("creatorPage") };
  const source = page.defaultLocale;
  // The form writes the page's own language, so it shows that one: never a translation to save over it.
  const inSource = (text: LocalizedText | null) =>
    (text as Record<string, string | undefined> | null)?.[source] ?? "";
  return (
    <div className="desk opening">
      <AppHeader locale={locale} place="teach" />
      <main className="app-page app-page-narrow">
        <h1 className="app-title">
          <Rising text={words.editTitle} />
        </h1>
        {actionData?.saved ? <Notice tone="success" title={words.saved} toast /> : null}
        {actionData && !actionData.saved ? (
          <Notice tone="error" title={actionData.message ?? words.colorHint} />
        ) : null}
        <Form method="post" className="app-form">
          <input type="hidden" name="spaceId" value={spaceId} />
          <input type="hidden" name="pageLocale" value={source} />
          <TextField
            label={words.nameLabel}
            name="name"
            defaultValue={inSource(page.name)}
            required
          />
          <TextField
            label={words.taglineLabel}
            name="tagline"
            defaultValue={inSource(page.tagline)}
          />
          <TextField label={words.bioLabel} name="bio" defaultValue={inSource(page.bio)} />
          <TextField
            label={words.colorLabel}
            name="brandColor"
            hint={words.colorHint}
            defaultValue={page.brandColor ?? ""}
          />
          <Button type="submit">{words.save}</Button>
        </Form>
        <TextLink href="/creador">{words.title}</TextLink>
      </main>
    </div>
  );
}

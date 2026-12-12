import { BRAND } from "@learning-routes/core/locales";
import { redirect } from "react-router";
import { runApiAction } from "../app-api.server";
import { AppHeader } from "../app-pages/app-header";
import "../app-pages/app-pages.css";
import { ConnectTabs } from "../app-pages/connect-tabs";
import { useFrameWords } from "../app-pages/frame-words";
import { NoSpaceYet } from "../app-pages/no-space-yet";
import { pageContext } from "../context";
import { usePageWords } from "../page-words";
import { localeAndWords } from "../page-words.server";
import { TextLink } from "../ui/parts";
import { Rising } from "../ui/rising";
import type { Route } from "./+types/conecta";

// "Conecta tu asistente", under Enseñar (Platform STEP 5 §5): the server's address, and a
// button that copies it. The steps for each assistant are in docs/mcp.md.

export async function loader({ request, context }: Route.LoaderArgs) {
  const who = await runApiAction<{ teaches: boolean }>(context, request, "enrollment.list", {});
  if (who.status === 401) {
    throw redirect("/sign-in");
  }
  return {
    ...localeAndWords(request, "connect", "connectClients"),
    address: `${context.get(pageContext).appOrigin}/mcp`,
    teaches: who.body?.ok === true && who.body.output?.teaches === true,
  };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData }: Route.MetaArgs) {
  // No words when the loader failed: the page is titled with the name alone.
  const part = loaderData?.pageWords?.connect.connectAssistant;
  return [{ title: part ? `${part} · ${BRAND}` : BRAND }, { name: "robots", content: "noindex" }];
}

export default function Conecta({ loaderData }: Route.ComponentProps) {
  const frame = useFrameWords();
  const { locale, address, teaches } = loaderData;
  const words = usePageWords("connect");
  return (
    <div className="desk opening">
      <AppHeader locale={locale} place="teach" />
      <main className="app-page app-page-narrow">
        <h1 className="app-title">
          <Rising text={words.connectAssistant} />
        </h1>
        {teaches ? (
          <>
            <p className="app-copy">{words.connectIntro}</p>
            <ConnectTabs address={address} />
            <TextLink href="/creador/conexiones">{words.seeConnections}</TextLink>
          </>
        ) : (
          <NoSpaceYet words={words} back={frame.appPages.backToMyRoutes} />
        )}
      </main>
    </div>
  );
}

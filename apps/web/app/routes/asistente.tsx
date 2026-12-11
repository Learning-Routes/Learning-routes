import { BRAND } from "@learning-routes/core/locales";
import type { OwnSpace } from "@learning-routes/core/repos/ports";
import { useCallback } from "react";
import { redirect } from "react-router";
import { runApiAction } from "../app-api.server";
import { AgentTransport } from "../studio/agent-transport";
import { DemoTransport } from "../studio/session-transport";
import { StudioPage } from "../studio/studio-page";
import "../studio/studio.css";
import { usePageWords } from "../page-words";
import { localeAndWords } from "../page-words.server";
import type { Route } from "./+types/asistente";

// "Tu asistente" (Platform STEP 10): where a creator builds a route by talking, with the space's
// agent. ?demo plays the scripted demo instead, through the same protocol.

const EDITORS: readonly string[] = ["owner", "coeditor"];

export async function loader({ request, context }: Route.LoaderArgs) {
  const owned = await runApiAction<OwnSpace[]>(context, request, "space.list", {});
  if (owned.status === 401) {
    throw redirect("/sign-in");
  }
  const demo = new URL(request.url).searchParams.get("demo");
  const isDemo = demo !== null;
  const space = (owned.body?.output ?? []).find((each) => EDITORS.includes(each.role));
  // Someone who edits no space has no assistant: Enseñar tells them how to start.
  if (!(space || isDemo)) {
    throw redirect("/creador");
  }
  return {
    ...localeAndWords(request, "assistant"),
    spaceId: space?.id ?? null,
    isDemo,
    // ?demo=largo plays the same demo with the preview of a long, real lesson.
    isLongDemo: demo === "largo",
  };
}

export const headers: Route.HeadersFunction = () => ({ "Cache-Control": "no-store" });

export function meta({ loaderData }: Route.MetaArgs) {
  // No words when the loader failed: the page is titled with the name alone.
  const part = loaderData?.pageWords?.assistant.pageTitle;
  return [{ title: part ? `${part} · ${BRAND}` : BRAND }, { name: "robots", content: "noindex" }];
}

const STILL = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Assistant({ loaderData }: Route.ComponentProps) {
  const { spaceId, isDemo, isLongDemo, locale } = loaderData;
  const connect = useCallback(
    () =>
      isDemo || !spaceId
        ? new DemoTransport(
            (ms) => new Promise((resolve) => setTimeout(resolve, STILL() ? Math.min(ms, 60) : ms)),
            isLongDemo,
          )
        : new AgentTransport({ origin: window.location.origin, spaceId, locale }),
    [isDemo, isLongDemo, spaceId, locale],
  );
  return <StudioPage words={usePageWords("assistant")} connect={connect} />;
}

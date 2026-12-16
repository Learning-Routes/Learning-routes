import { CREATOR_TEXT } from "@learning-routes/core/copy/creator";
import { UI_COPY } from "@learning-routes/core/copy/ui";
import type { LocaleCode } from "@learning-routes/core/locales";
import { paths } from "@learning-routes/core/paths";
import type { PublicRoute, PublicSpace } from "@learning-routes/public-read/reads";
import { ThemeToggle } from "../ui/theme-toggle";
import { inLocale } from "./words";

// What a creator's page and a route's page share (Platform STEP 4 §5).

export const lessonsOf = (route: PublicRoute) =>
  route.modules.map((module) => module.lessons.length);

/** The first letter of a name, until photos arrive in STEP 10. */
export function Avatar({ name }: { name: string }) {
  return (
    <span className="creator-avatar" aria-hidden="true">
      {[...name][0]?.toUpperCase()}
    </span>
  );
}

export interface Links {
  appOrigin: string;
  platformOrigin: string;
}

export function CreatorHeader({
  space,
  locale,
  appOrigin,
  children,
}: {
  space: PublicSpace;
  locale: LocaleCode;
  appOrigin: string;
  children?: React.ReactNode;
}) {
  const name = inLocale(space.name, locale);
  return (
    <header className="site-header">
      <a className="brand" href={paths.creator(locale, space.slug)}>
        <Avatar name={name} />
        {name}
      </a>
      <nav className="site-nav" aria-label={CREATOR_TEXT[locale].routes}>
        {children}
        <a className="nav-link" href={`${appOrigin}/sign-in`}>
          {CREATOR_TEXT[locale].signIn}
        </a>
      </nav>
      <ThemeToggle toDark={UI_COPY[locale].toDark} toLight={UI_COPY[locale].toLight} />
    </header>
  );
}

export function CreatorFooter({
  space,
  locale,
  platformOrigin,
}: {
  space: PublicSpace;
  locale: LocaleCode;
  platformOrigin: string;
}) {
  return (
    <footer className="creator-footer">
      <span>{`© ${inLocale(space.name, locale)}`}</span>
      <a className="text-link" href={platformOrigin}>
        {CREATOR_TEXT[locale].madeWith}
      </a>
    </footer>
  );
}

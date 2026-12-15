/**
 * What search engines and link previews are told about each page. No Angular here: the app, the
 * build step that writes each locale's <head> (scripts/seo.mjs) and the browser suite share it.
 */

/** One language's entry of environment `personal.seo`. */
export interface SeoCopy {
  /** The page title: the browser tab's and the search result's. */
  readonly title?: string;
  /** The line under the title in results and link previews. */
  readonly description?: string;
  /** The owner's job title, for the structured data. */
  readonly jobTitle?: string;
}

/** The owner details the SEO output is built from (environment `personal`). */
export interface SeoOwner {
  readonly name: string;
  readonly pitch: string;
  readonly siteUrl: string;
  readonly seo?: Readonly<Record<string, SeoCopy>> | null;
}

// Constant objects rather than enums: Node runs this file with type stripping, which has no enums.

/** How a route may appear in search. */
export const RobotsPolicy = {
  Index: "index, follow",
  /** Kept out of results; its links are still followed. */
  NoIndex: "noindex, follow"
} as const;
export type RobotsPolicy = typeof RobotsPolicy[keyof typeof RobotsPolicy];

/** The app's routes, as far as search is concerned. */
export const SeoRoute = {
  Resume: "",
  Assistant: "assistant",
  NotFound: "page-not-found"
} as const;
export type SeoRoute = typeof SeoRoute[keyof typeof SeoRoute];

/** The resume is the page to find; the assistant is a tool and the 404 page is not content. */
const POLICIES: Readonly<Record<SeoRoute, RobotsPolicy>> = {
  [SeoRoute.Resume]: RobotsPolicy.Index,
  [SeoRoute.Assistant]: RobotsPolicy.NoIndex,
  [SeoRoute.NotFound]: RobotsPolicy.NoIndex
};

/** The routes listed in the sitemap: the ones search may show. */
export const INDEXABLE_ROUTES: readonly SeoRoute[] =
  (Object.keys(POLICIES) as SeoRoute[]).filter(route => POLICIES[route] === RobotsPolicy.Index);

/** The route a router path ("/", "/assistant?x=1", "/anything-else") belongs to. */
export function seoRoute(path: string): SeoRoute {
  const clean = path.split(/[?#]/)[0].replace(/^\/+|\/+$/g, "");
  return clean === SeoRoute.Resume || clean === SeoRoute.Assistant ? clean : SeoRoute.NotFound;
}

export function robotsPolicy(route: SeoRoute): RobotsPolicy {
  return POLICIES[route];
}

/** The resume's title and description in a language; English copy, then the defaults, fill gaps. */
export function pageSeo(owner: SeoOwner, locale: string): Required<Pick<SeoCopy, "title" | "description">> & Pick<SeoCopy, "jobTitle"> {
  const copy = owner.seo?.[locale] ?? owner.seo?.["en"];
  return {
    title: copy?.title || `Live Resume - ${owner.name}`,
    description: copy?.description || owner.pitch,
    jobTitle: copy?.jobTitle
  };
}

/** The one address a page should be known by: https://site/<locale>/<route>. */
export function canonicalUrl(siteUrl: string, locale: string, route: SeoRoute = SeoRoute.Resume): string {
  return `${siteUrl.replace(/\/+$/, "")}/${locale}/${route}`;
}

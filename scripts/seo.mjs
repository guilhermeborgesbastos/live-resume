#!/usr/bin/env node
// Writes what search engines and link previews read, after the localized builds:
//
//   node scripts/seo.mjs        (the last step of `npm run build-locale`)
//
//   dist/<locale>/browser/<locale>/index.html   the seo:start…seo:end block of its <head> becomes
//                                               that language's title, description, canonical
//                                               address, language links, Open Graph/Twitter tags
//                                               and JSON-LD
//   dist/root/robots.txt, dist/root/sitemap.xml the files crawlers ask the domain root for
//   dist/root/index.html                        the page served at the bare domain: the English one
//
// Angular cannot translate index.html, so without this step every language would ship the same
// English head. Everything comes from `personal` in src/environments/environment.prod.ts and the CV
// data in src/assets/data; nothing about the owner is written here. Node runs the TypeScript
// sources directly (type stripping, Node 22.18+).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { INDEXABLE_ROUTES, RobotsPolicy, canonicalUrl, pageSeo } from "../src/app/core/seo.ts";

export const LOCALES = ["en", "pt"];
/** The language a visitor with neither gets, and the one the bare domain serves. */
export const DEFAULT_LOCALE = "en";
/** Open Graph wants a territory with the language. */
const OG_LOCALES = { en: "en_US", pt: "pt_BR" };
const SHARE_IMAGE = "assets/og-image.png";
const BLOCK = /<!-- seo:start[\s\S]*?<!-- seo:end -->/;

const escapeHtml = value => String(value)
  .replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** JSON for an inline script: "<" is escaped so no text can close the element. */
const inlineJson = value => JSON.stringify(value).replace(/</g, "\\u003c");

const siteRoot = owner => owner.siteUrl.replace(/\/+$/, "");
const absoluteLinks = links => [...new Set(links.filter(link => /^https?:\/\//.test(link)))];
const inLanguage = (entries, locale) => entries?.find(entry => entry.language === locale) ?? entries?.[0];

/** Width and height of a PNG, from its header. */
export function pngSize(bytes) {
  if (bytes.length < 24 || bytes.toString("latin1", 1, 4) !== "PNG") {
    throw new Error("the share image is not a PNG");
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

/**
 * The page, the site and the person behind it, as schema.org JSON-LD. Only facts the resume
 * shows: profiles, employer, schools and languages come from the CV data.
 */
export function structuredData(owner, locale, cv) {
  const site = siteRoot(owner);
  const seo = pageSeo(owner, locale);
  const canonical = canonicalUrl(owner.siteUrl, locale);
  const person = `${site}/#person`;
  const website = `${site}/#website`;
  const current = cv.experiences.find(experience => !experience.endAt);
  const profiles = absoluteLinks((cv.about.medias ?? []).map(media => media.http));
  const schools = [...new Set((cv.about.education ?? []).map(entry => entry.school))];
  const languages = (cv.about.languages ?? []).map(entry => inLanguage(entry.internationalizations, locale)?.name).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": website, url: `${site}/`, name: `Live Resume - ${owner.name}`, inLanguage: LOCALES },
      {
        "@type": "ProfilePage",
        "@id": `${canonical}#webpage`,
        url: canonical,
        name: seo.title,
        description: seo.description,
        inLanguage: locale,
        isPartOf: { "@id": website },
        mainEntity: { "@id": person }
      },
      {
        "@type": "Person",
        "@id": person,
        name: owner.name,
        url: canonical,
        ...(seo.jobTitle ? { jobTitle: seo.jobTitle } : {}),
        ...(current ? { worksFor: { "@type": "Organization", name: current.companyName } } : {}),
        ...(schools.length ? { alumniOf: schools.map(name => ({ "@type": "EducationalOrganization", name })) } : {}),
        ...(languages.length ? { knowsLanguage: languages } : {}),
        ...(profiles.length ? { sameAs: profiles } : {})
      }
    ]
  };
}

/** The tags that replace the seo block of a locale's index.html. */
export function headTags(owner, locale, cv, image) {
  const seo = pageSeo(owner, locale);
  const canonical = canonicalUrl(owner.siteUrl, locale);
  const imageUrl = `${siteRoot(owner)}/${locale}/${SHARE_IMAGE}`;
  const meta = (attribute, name, content) => `<meta ${attribute}="${name}" content="${escapeHtml(content)}"/>`;
  return [
    `<title>${escapeHtml(seo.title)}</title>`,
    meta("name", "description", seo.description),
    meta("name", "keywords", [`${owner.name} Live Resume`, `${owner.name} Resume`, `${owner.name} CV`, `Curriculum ${owner.name}`, `${owner.brand} live resume`].join(", ")),
    meta("name", "robots", RobotsPolicy.Index),
    `<link rel="canonical" href="${escapeHtml(canonical)}"/>`,
    ...LOCALES.map(other => `<link rel="alternate" hreflang="${other}" href="${escapeHtml(canonicalUrl(owner.siteUrl, other))}"/>`),
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(canonicalUrl(owner.siteUrl, DEFAULT_LOCALE))}"/>`,
    meta("property", "og:type", "website"),
    meta("property", "og:site_name", `Live Resume - ${owner.name}`),
    meta("property", "og:title", seo.title),
    meta("property", "og:description", seo.description),
    meta("property", "og:url", canonical),
    meta("property", "og:locale", OG_LOCALES[locale]),
    ...LOCALES.filter(other => other !== locale).map(other => meta("property", "og:locale:alternate", OG_LOCALES[other])),
    meta("property", "og:image", imageUrl),
    meta("property", "og:image:type", "image/png"),
    meta("property", "og:image:width", image.width),
    meta("property", "og:image:height", image.height),
    meta("property", "og:image:alt", seo.title),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", seo.title),
    meta("name", "twitter:description", seo.description),
    meta("name", "twitter:image", imageUrl),
    `<script type="application/ld+json">${inlineJson(structuredData(owner, locale, cv))}</script>`
  ];
}

/** A locale's index.html with its seo block filled in. */
export function localizeHead(html, tags) {
  if (!BLOCK.test(html)) {
    throw new Error("index.html has no <!-- seo:start … seo:end --> block to fill");
  }
  // The markers stay, so running the step again on the same build replaces the block again.
  return html.replace(BLOCK, () => ["<!-- seo:start -->", ...tags, "<!-- seo:end -->"].join("\n  "));
}

/** Every page search may show, in each language, with its translations. Only canonical addresses. */
export function sitemapXml(owner) {
  const escapeXml = value => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const address = (locale, route) => escapeXml(canonicalUrl(owner.siteUrl, locale, route));
  const urls = INDEXABLE_ROUTES.flatMap(route => LOCALES.map(locale => [
    "  <url>",
    `    <loc>${address(locale, route)}</loc>`,
    ...LOCALES.map(other => `    <xhtml:link rel="alternate" hreflang="${other}" href="${address(other, route)}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${address(DEFAULT_LOCALE, route)}"/>`,
    "  </url>"
  ].join("\n")));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    ""
  ].join("\n");
}

/** Everything may be crawled: the pages kept out of search say so themselves (a robots meta tag). */
export function robotsTxt(owner) {
  return ["User-agent: *", "Allow: /", "", `Sitemap: ${siteRoot(owner)}/sitemap.xml`, ""].join("\n");
}

function run() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const read = path => readFileSync(join(root, path), "utf8");
  return import("../src/environments/environment.prod.ts").then(({ environment }) => {
    const owner = environment.personal;
    if (!/^https:\/\/[^/]+/.test(owner.siteUrl ?? "")) {
      throw new Error("personal.siteUrl in environment.prod.ts must be the site's https:// address");
    }
    const cv = { about: JSON.parse(read("src/assets/data/about.json")), experiences: JSON.parse(read("src/assets/data/experiences.json")) };
    const image = pngSize(readFileSync(join(root, "src", SHARE_IMAGE)));

    const pages = {};
    for (const locale of LOCALES) {
      const file = join(root, "dist", locale, "browser", locale, "index.html");
      if (!existsSync(file)) {
        throw new Error(`${file} is missing: build the ${locale} locale first`);
      }
      pages[locale] = localizeHead(readFileSync(file, "utf8"), headTags(owner, locale, cv, image));
      writeFileSync(file, pages[locale]);
    }

    const rootDir = join(root, "dist", "root");
    mkdirSync(rootDir, { recursive: true });
    writeFileSync(join(rootDir, "robots.txt"), robotsTxt(owner));
    writeFileSync(join(rootDir, "sitemap.xml"), sitemapXml(owner));
    writeFileSync(join(rootDir, "index.html"), pages[DEFAULT_LOCALE]);
    console.log(`seo: wrote the head of ${LOCALES.join(" and ")}, and dist/root (robots.txt, sitemap.xml, index.html) for ${siteRoot(owner)}`);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch(error => {
    console.error(`seo: ${error.message}`);
    process.exit(1);
  });
}

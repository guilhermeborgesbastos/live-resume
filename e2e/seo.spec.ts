import { canonicalUrl, pageSeo, RobotsPolicy, SeoRoute } from "../src/app/core/seo";
import { expect, LOCALES, openResume, OWNER, test } from "./fixtures";

// What search engines and link previews get: the tags scripts/seo.mjs writes into each locale's
// index.html, the files at the domain root, and the tags the app corrects on its other routes.

const SITE = OWNER.siteUrl.replace(/\/+$/, "");
const all = (html: string, pattern: RegExp) => [...html.matchAll(pattern)].map(match => match[1]);
/** The value of an HTML attribute as written (entities decoded). */
const decode = (value: string) => value.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

for (const locale of LOCALES) {
  test.describe(`${locale} head`, () => {
    test("the served HTML describes the resume in its language, without running the app", async ({ request }) => {
      const response = await request.get(`/${locale}/`);
      expect(response.status()).toBe(200);
      const html = await response.text();
      const seo = pageSeo(OWNER, locale);
      const canonical = canonicalUrl(OWNER.siteUrl, locale);

      expect(html).toContain(`<html lang="${locale}"`);
      // One of each: a second title, description or robots tag would be read as a conflict.
      expect(all(html, /<title>([^<]*)<\/title>/g).map(decode)).toEqual([seo.title]);
      expect(all(html, /<meta name="description" content="([^"]*)"/g).map(decode)).toEqual([seo.description]);
      expect(all(html, /<meta name="robots" content="([^"]*)"/g)).toEqual([RobotsPolicy.Index]);
      expect(all(html, /<link rel="canonical" href="([^"]*)"/g)).toEqual([canonical]);

      // Each language points at itself and at the other; visitors with neither get English.
      const alternates = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)]
        .map(match => [match[1], match[2]]));
      expect(alternates).toEqual({
        ...Object.fromEntries(LOCALES.map(other => [other, canonicalUrl(OWNER.siteUrl, other)])),
        "x-default": canonicalUrl(OWNER.siteUrl, "en")
      });

      // Link previews: absolute addresses, since crawlers ignore the page's base href.
      const property = (name: string) => all(html, new RegExp(`<meta property="${name}" content="([^"]*)"`, "g")).map(decode);
      expect(property("og:title")).toEqual([seo.title]);
      expect(property("og:description")).toEqual([seo.description]);
      expect(property("og:url")).toEqual([canonical]);
      expect(property("og:image")).toEqual([`${SITE}/${locale}/assets/og-image.png`]);
      expect(Number(property("og:image:width")[0])).toBeGreaterThan(600);
      expect(Number(property("og:image:height")[0])).toBeGreaterThan(300);
      expect(all(html, /<meta name="twitter:card" content="([^"]*)"/g)).toEqual(["summary_large_image"]);
      // The image the tags name is in this build.
      expect((await request.get(`/${locale}/assets/og-image.png`)).headers()["content-type"]).toBe("image/png");

      // Structured data: one block that parses, about the owner and this page.
      const blocks = all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g);
      expect(blocks).toHaveLength(1);
      const graph: Record<string, any>[] = JSON.parse(blocks[0])["@graph"];
      const byType = (type: string) => graph.find(node => node["@type"] === type)!;
      expect(byType("Person")).toMatchObject({ "@id": `${SITE}/#person`, name: OWNER.name, url: canonical });
      expect(byType("ProfilePage")).toMatchObject({
        url: canonical, name: seo.title, inLanguage: locale, mainEntity: { "@id": `${SITE}/#person` }
      });
      expect(byType("WebSite")).toMatchObject({ "@id": `${SITE}/#website`, url: `${SITE}/` });
      for (const profile of byType("Person").sameAs ?? []) {
        expect(profile).toMatch(/^https?:\/\//);
      }
    });

    test("the app keeps one title, description, robots rule and canonical address", async ({ page }) => {
      await openResume(page, locale);
      const seo = pageSeo(OWNER, locale);
      await expect(page).toHaveTitle(seo.title);
      await expect(page.locator("head title")).toHaveCount(1);
      await expect(page.locator("head meta[name='description']")).toHaveCount(1);
      await expect(page.locator("head meta[name='description']")).toHaveAttribute("content", seo.description);
      await expect(page.locator("head meta[name='robots']")).toHaveCount(1);
      await expect(page.locator("head meta[name='robots']")).toHaveAttribute("content", RobotsPolicy.Index);
      await expect(page.locator("head link[rel='canonical']")).toHaveCount(1);
      await expect(page.locator("head link[rel='canonical']")).toHaveAttribute("href", canonicalUrl(OWNER.siteUrl, locale));
      // A section link changes the fragment, not the page: its address stays the same.
      await page.goto(`/${locale}/posts`);
      await expect(page).toHaveURL(new RegExp(`/${locale}/#posts$`));
      await expect(page.locator("head link[rel='canonical']")).toHaveAttribute("href", canonicalUrl(OWNER.siteUrl, locale));
    });

    test("the assistant and unknown addresses stay out of search", async ({ page }) => {
      const robots = page.locator("head meta[name='robots']");
      const canonical = page.locator("head link[rel='canonical']");

      await page.goto(`/${locale}/${SeoRoute.Assistant}`);
      await expect(page.locator("app-assistant-page h1")).toBeVisible();
      await expect(robots).toHaveAttribute("content", RobotsPolicy.NoIndex);
      await expect(robots).toHaveCount(1);
      await expect(canonical).toHaveCount(0);

      // Back on the resume, inside the app: indexable again, with its address.
      await page.locator("app-header .logo").click();
      await expect(page.locator("app-resume")).toBeVisible();
      await expect(robots).toHaveAttribute("content", RobotsPolicy.Index);
      await expect(canonical).toHaveAttribute("href", canonicalUrl(OWNER.siteUrl, locale));

      // The server answers an unknown address with the app (200), so the page itself says noindex.
      await page.goto(`/${locale}/nothing-here`);
      await expect(page.locator("app-page-not-found .page-not-found-text")).toBeVisible();
      await expect(robots).toHaveAttribute("content", RobotsPolicy.NoIndex);
      await expect(canonical).toHaveCount(0);
    });
  });
}

test.describe("domain root", () => {
  test("robots.txt allows crawling and names the sitemap", async ({ request }) => {
    const response = await request.get("/robots.txt");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/plain");
    const lines = (await response.text()).split("\n").map(line => line.trim()).filter(Boolean);
    expect(lines).toEqual(["User-agent: *", "Allow: /", `Sitemap: ${SITE}/sitemap.xml`]);
  });

  test("sitemap.xml lists each language's resume once, with its translations", async ({ request }) => {
    const response = await request.get("/sitemap.xml");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("xml");
    const xml = await response.text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);

    const locations = all(xml, /<loc>([^<]*)<\/loc>/g);
    expect(locations).toEqual(LOCALES.map(locale => canonicalUrl(OWNER.siteUrl, locale)));
    // Pages kept out of search are not offered to it, and no dates or priorities are made up.
    expect(xml).not.toContain(SeoRoute.Assistant);
    expect(xml).not.toMatch(/<lastmod>|<priority>|<changefreq>/);
    // Every listed page is served, and says the same address about itself.
    for (const location of locations) {
      const page = await request.get(new URL(location).pathname);
      expect(page.status(), location).toBe(200);
      expect(await page.text()).toContain(`<link rel="canonical" href="${location}"/>`);
    }
    expect(all(xml, /hreflang="x-default" href="([^"]*)"/g)).toEqual(locations.map(() => canonicalUrl(OWNER.siteUrl, "en")));
  });

  test("the old per-locale copies are gone", async ({ request }) => {
    for (const locale of LOCALES) {
      expect((await request.get(`/${locale}/robots.txt`)).status()).toBe(404);
      expect((await request.get(`/${locale}/sitemap.xml`)).status()).toBe(404);
    }
  });
});

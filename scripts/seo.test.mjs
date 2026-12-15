// Checks scripts/seo.mjs on the frozen fixture CV (src/testing/cv), never on the real CV data.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { headTags, localizeHead, pngSize, robotsTxt, sitemapXml, structuredData } from "./seo.mjs";

const fixture = name => JSON.parse(readFileSync(new URL(`../src/testing/cv/${name}.json`, import.meta.url), "utf8"));
const CV = { about: fixture("about"), experiences: fixture("experiences") };
const OWNER = {
  name: "Ada & Co <Example>",
  brand: "ada",
  pitch: "Hello, I'm Ada.",
  siteUrl: "https://example.com/",
  seo: {
    en: { title: "Ada | Engineer", description: "Ada's \"live\" resume.", jobTitle: "Engineer" },
    pt: { title: "Ada | Engenheira", description: "O currículo da Ada.", jobTitle: "Engenheira" }
  }
};
const IMAGE = { width: 1200, height: 630 };

test("a locale's head carries its own copy, address and translations", () => {
  const head = headTags(OWNER, "pt", CV, IMAGE).join("\n");
  assert.match(head, /<title>Ada \| Engenheira<\/title>/);
  assert.match(head, /<meta name="description" content="O currículo da Ada\."\/>/);
  assert.match(head, /<link rel="canonical" href="https:\/\/example\.com\/pt\/"\/>/);
  assert.match(head, /<link rel="alternate" hreflang="en" href="https:\/\/example\.com\/en\/"\/>/);
  assert.match(head, /<link rel="alternate" hreflang="pt" href="https:\/\/example\.com\/pt\/"\/>/);
  assert.match(head, /<link rel="alternate" hreflang="x-default" href="https:\/\/example\.com\/en\/"\/>/);
  assert.match(head, /<meta property="og:locale" content="pt_BR"\/>/);
  assert.match(head, /<meta property="og:image" content="https:\/\/example\.com\/pt\/assets\/og-image\.png"\/>/);
  assert.match(head, /<meta property="og:image:width" content="1200"\/>/);
  for (const tag of ["<title>", 'name="description"', 'name="robots"', 'rel="canonical"', 'property="og:url"']) {
    assert.equal(head.split(tag).length - 1, 1, `one ${tag}`);
  }
});

test("owner text is escaped in tags and cannot close the JSON-LD script", () => {
  const head = headTags(OWNER, "en", CV, IMAGE).join("\n");
  assert.ok(head.includes(`<meta name="description" content="Ada's &quot;live&quot; resume."/>`));
  assert.match(head, /<meta name="keywords" content="Ada &amp; Co &lt;Example&gt; Live Resume/);
  const script = /<script type="application\/ld\+json">([\s\S]*)<\/script>/.exec(head)[1];
  assert.ok(!script.includes("<"), "no raw < inside the script");
  assert.equal(JSON.parse(script)["@graph"].find(node => node["@type"] === "Person").name, OWNER.name);
});

test("structured data states only what the CV data holds", () => {
  const graph = structuredData(OWNER, "pt", CV)["@graph"];
  const person = graph.find(node => node["@type"] === "Person");
  const current = CV.experiences.find(experience => !experience.endAt);
  assert.equal(person["@id"], "https://example.com/#person");
  assert.equal(person.jobTitle, "Engenheira");
  assert.deepEqual(person.worksFor, { "@type": "Organization", name: current.companyName });
  assert.deepEqual(person.alumniOf.map(school => school.name), [...new Set(CV.about.education.map(entry => entry.school))]);
  assert.deepEqual(person.knowsLanguage,
    CV.about.languages.map(entry => entry.internationalizations.find(i18n => i18n.language === "pt").name));
  assert.ok(person.sameAs.length > 0 && person.sameAs.every(link => /^https?:\/\//.test(link)));
  assert.equal(new Set(person.sameAs).size, person.sameAs.length);
  for (const invented of ["email", "telephone", "address", "birthDate", "aggregateRating", "award"]) {
    assert.ok(!(invented in person), invented);
  }
  const page = graph.find(node => node["@type"] === "ProfilePage");
  assert.equal(page.url, "https://example.com/pt/");
  assert.deepEqual(page.mainEntity, { "@id": person["@id"] });
});

test("without seo settings the title and description fall back to the defaults", () => {
  const head = headTags({ ...OWNER, seo: null }, "en", CV, IMAGE).join("\n");
  assert.match(head, /<title>Live Resume - Ada &amp; Co &lt;Example&gt;<\/title>/);
  assert.ok(head.includes(`<meta name="description" content="Hello, I'm Ada."/>`));
  const person = structuredData({ ...OWNER, seo: null }, "en", CV)["@graph"].find(node => node["@type"] === "Person");
  assert.ok(!("jobTitle" in person));
});

test("the seo block is replaced, again on a second run, and its absence is an error", () => {
  const html = "<head>\n  <!-- seo:start\n   notes -->\n  <title>Live Resume</title>\n  <!-- seo:end -->\n  <link rel=\"icon\">\n</head>";
  const once = localizeHead(html, ["<title>One</title>"]);
  assert.ok(once.includes("<title>One</title>") && !once.includes("Live Resume") && once.includes('<link rel="icon">'));
  const twice = localizeHead(once, ["<title>Two</title>"]);
  assert.ok(twice.includes("<title>Two</title>") && !twice.includes("One"));
  assert.throws(() => localizeHead("<head></head>", []), /seo:start/);
});

test("the sitemap lists each language's resume with its translations, and nothing else", () => {
  const xml = sitemapXml(OWNER);
  assert.deepEqual([...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(match => match[1]), ["https://example.com/en/", "https://example.com/pt/"]);
  assert.equal(xml.split('hreflang="x-default" href="https://example.com/en/"').length - 1, 2);
  assert.ok(!/assistant|page-not-found|lastmod|priority/.test(xml));
});

test("robots.txt allows everything and names the sitemap on the site's own domain", () => {
  assert.equal(robotsTxt(OWNER), "User-agent: *\nAllow: /\n\nSitemap: https://example.com/sitemap.xml\n");
});

test("the share image's size is read from the file", () => {
  assert.deepEqual(pngSize(readFileSync(new URL("../src/assets/og-image.png", import.meta.url))), { width: 1197, height: 626 });
  assert.throws(() => pngSize(Buffer.from("not an image at all, just some text")), /PNG/);
});

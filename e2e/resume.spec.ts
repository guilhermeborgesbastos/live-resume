import { Locator, Page } from "@playwright/test";
import { join } from "path";
import { pageSeo } from "../src/app/core/seo";
import { environment } from "../src/environments/environment.prod";
import {
  APP_CHECK_TOKEN, expect, FIREBASE_CONFIGURED, isMobile, Locale, LOCALES, openResume, OWNER, RECAPTCHA_TOKEN, test, TEXT
} from "./fixtures";

const SECTIONS = ["about", "experience", "posts", "contact"] as const;

/** The featured book (environment `personal.book`); a build without one has no section. */
const BOOK: Record<string, { siteUrl: string; readUrl: string; listenUrl: string; cover: string }> | null = OWNER.book ?? null;

/** The campaign tags every link to the book's site carries, besides its `utm_content`. */
const BOOK_CAMPAIGN = { utm_source: "live_resume", utm_medium: "referral", utm_campaign: "book_coauthor" };

/**
 * Performs a quick horizontal finger swipe with real (CDP-injected) touch input so HammerJS
 * sees the same pointer stream as on a phone. A mouse drag is not used because starting it
 * on a card link turns it into a native link drag, which cancels the gesture.
 */
async function swipe(page: Page, target: Locator, direction: "left" | "right"): Promise<void> {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) {
    throw new Error("swipe target has no bounding box");
  }
  const y = Math.round(box.y + Math.min(box.height / 2, 150));
  const [startX, endX] = direction === "left"
    ? [box.x + box.width * 0.8, box.x + box.width * 0.2]
    : [box.x + box.width * 0.2, box.x + box.width * 0.8];
  const cdp = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) => cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: x === undefined ? [] : [{ x: Math.round(x), y }]
  });
  await touch("touchStart", startX);
  for (let step = 1; step <= 5; step++) {
    await touch("touchMove", startX + (endX - startX) * step / 5);
  }
  await touch("touchEnd");
  await cdp.detach();
}

/**
 * Asserts that loading a URL with a #fragment scrolled the page to that section. On narrow
 * screens the content above grows after the first scroll (experience/posts data); the resume
 * keeps the target aligned while it settles.
 */
async function expectScrolledToSection(page: Page, section: string): Promise<void> {
  await expect(page.locator(`section#${section}`)).toBeInViewport();
}

async function openMobileMenuIfNeeded(page: Page): Promise<void> {
  if (isMobile(page) && !(await page.locator("app-header .nav-container").isVisible())) {
    await page.locator("app-header .navbar-toggle fa-icon").click();
    await expect(page.locator("app-header .nav-container")).toBeVisible();
  }
}

for (const locale of LOCALES) {
  const text = TEXT[locale];

  test.describe(`${locale} resume`, () => {

    test("boots and renders every section without layout overflow", async ({ page, diagnostics }, testInfo) => {
      await openResume(page, locale);

      if (FIREBASE_CONFIGURED && environment.firebaseConfig.measurementId) {
        // Firebase Analytics initialized (against the fixture's stubs) and recorded the screen view.
        await expect.poll(() => diagnostics.externalRequests.some(r => r.includes("googletagmanager.com/gtag/js"))).toBe(true);
        await expect.poll(() => page.evaluate(() => ((window as any).dataLayer ?? [])
          .some((entry: IArguments) => entry[0] === "event" && entry[1] === "screen_view"))).toBe(true);
      } else {
        // Without a Firebase project nothing leaves the browser.
        await page.waitForTimeout(500);
        expect(diagnostics.externalRequests.filter(r => /googleapis|googletagmanager/.test(r))).toEqual([]);
      }

      await expect(page).toHaveTitle(pageSeo(OWNER, locale).title);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.locator("app-header header")).toBeVisible();
      await expect(page.locator("app-header .logo")).toHaveText(OWNER.brand);

      for (const id of ["welcome", ...SECTIONS]) {
        await expect(page.locator(`section#${id}`)).toBeAttached();
        expect((await page.locator(`section#${id}`).boundingBox())?.height ?? 0, `#${id} height`).toBeGreaterThan(100);
      }
      await expect(page.locator("app-footer footer")).toBeAttached();

      // Translated static (xlf) strings.
      await expect(page.locator("app-header a[href='#about'] span")).toHaveText(text.nav.about);
      await expect(page.locator("app-header a[href='#experience'] span")).toHaveText(text.nav.experience);
      await expect(page.locator("app-header a[href='#posts'] span")).toHaveText(text.nav.posts);
      await expect(page.locator("app-header a[href='#contact'] span")).toHaveText(text.nav.contact);
      const sideProject = page.locator("app-header a.side-project-link");
      if (OWNER.sideProjectUrl) {
        await expect(sideProject).toHaveAttribute("href", OWNER.sideProjectUrl);
        await expect(sideProject).toHaveAttribute("target", "_blank");
        await expect(sideProject).toHaveAttribute("rel", "noopener");
        await expect(sideProject.locator("span[itemprop='name']")).toHaveText(text.nav.sideProject);
      } else {
        await expect(sideProject).toHaveCount(0);
      }
      await expect(page.locator("#about h1")).toHaveText(text.nav.about);
      await expect(page.locator("#about .years-old")).toContainText(text.yearsOld);
      await expect(page.locator("#posts h1")).toHaveText(text.nav.posts);
      await expect(page.locator("#contact h1")).toHaveText(text.nav.contact);
      await expect(page.locator("app-posts-carousel button.read-more").first()).toHaveText(text.readMore);
      await expect(page.locator("app-header .language-container a.active")).toHaveText(locale.toUpperCase());

      // Timeline milestones use locale-formatted month abbreviations (built in code via LocalizedDatePipe).
      const months = locale === "en"
        ? /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/
        : /^(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\.$/;
      const monthLabels = await page.locator("app-experience-timeline .popupSpan .month").allTextContents();
      expect(monthLabels.length).toBeGreaterThan(1);
      monthLabels.forEach(label => expect(label).toMatch(months));

      // Translated dynamic (JSON) content was injected and is not left on the placeholder.
      await expect(page.locator("#experience li .role").first()).not.toHaveText("Loading...");
      await expect(page.locator("app-posts-carousel h2.title").first()).not.toHaveText("Loading...");

      // No horizontal scrolling, and the primary content blocks stack without overlapping.
      // (Section backgrounds overlap by design, e.g. #experience is shifted up by 4em.)
      const layout = await page.evaluate(() => {
        const contentBlocks = [
          "#welcome",
          "#about .about-container",
          "#experience .overlay > .container",
          ...(document.querySelector("#book") ? ["#book > .container"] : []),
          "#posts > .container",
          "#contact > .container"
        ];
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          boxes: contentBlocks.map(id => {
            const rect = document.querySelector(id)!.getBoundingClientRect();
            return { id, top: rect.top + window.scrollY, bottom: rect.bottom + window.scrollY };
          })
        };
      });
      expect(layout.overflow, "horizontal overflow in px").toBeLessThanOrEqual(1);
      for (let i = 1; i < layout.boxes.length; i++) {
        expect(layout.boxes[i].top, `${layout.boxes[i].id} starts after ${layout.boxes[i - 1].id}`)
          .toBeGreaterThanOrEqual(layout.boxes[i - 1].bottom - 1);
      }

      const screenshot = await page.screenshot({
        fullPage: true,
        path: join(testInfo.project.outputDir, "..", "screenshots", `${testInfo.project.name}-${locale}-landing.png`)
      });
      await testInfo.attach(`${locale}-landing`, { body: screenshot, contentType: "image/png" });
    });

    test("header fragment links navigate and track the active section", async ({ page }) => {
      await openResume(page, locale);

      for (const section of SECTIONS) {
        await openMobileMenuIfNeeded(page);
        const link = page.locator(`app-header .nav-container a[href='#${section}']`);
        await link.click();

        await expect(page).toHaveURL(new RegExp(`/${locale}/#${section}$`));
        await expect(page.locator(`section#${section}`)).toBeInViewport();
        await expect(link).toHaveClass(/active/);
        await expect(page.locator("app-header .nav-container a.active")).toHaveCount(1);
        if (isMobile(page)) {
          await expect(page.locator("app-header .nav-container")).toBeHidden();
        }
      }

      // Plain scrolling (no link click) keeps the active state in sync.
      await page.evaluate(() => document.getElementById("experience")!.scrollIntoView());
      await expect(page.locator("app-header .nav-container a[href='#experience']")).toHaveClass(/active/);
      await page.evaluate(() => window.scrollTo(0, 400));
      await expect(page.locator("app-resume app-header")).toHaveClass(/sticky/);
    });

    test("deep links open on their section", async ({ page }) => {
      await openResume(page, locale, "#posts");
      await expectScrolledToSection(page, "posts");
      await openResume(page, locale, "#experience");
      await expectScrolledToSection(page, "experience");
      await openResume(page, locale, "#contact");
      await expectScrolledToSection(page, "contact");
      await page.goto(`/${locale}/contact`);
      await expect(page).toHaveURL(new RegExp(`/${locale}/#contact$`));
      await expectScrolledToSection(page, "contact");
    });

    test("featured book section offers the free book and audiobook", async ({ page, diagnostics }) => {
      await openResume(page, locale);
      const book = page.locator("section#book");
      if (!BOOK) {
        await expect(book).toHaveCount(0);
        return;
      }
      const edition = BOOK[locale];

      await book.scrollIntoViewIfNeeded();
      await expect(book.locator(".badge")).toHaveText(text.book.badge);
      await expect(book.locator("h1")).toHaveText(text.book.title);
      await expect(book.locator(".topics li")).toHaveText([...text.book.topics]);

      // The localized cover loads into a box its width/height attributes reserved.
      const cover = book.locator(".cover img");
      await expect(cover).toHaveAttribute("src", edition.cover);
      await expect(cover).toHaveAttribute("alt", text.book.coverAlt);
      await expect(cover).toHaveAttribute("width", "560");
      await expect(cover).toHaveAttribute("height", "840");
      await expect.poll(() => cover.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
      await expect(book.getByRole("link", { name: text.book.coverAlt })).toHaveCSS("cursor", "pointer");
      const coverBox = (await cover.boundingBox())!;
      expect(coverBox.height / coverBox.width).toBeCloseTo(1.5, 1);

      // Without a mouse the cover turns while it is in the middle of the screen, and lies flat
      // again once it is scrolled away. With a mouse it only turns on hover.
      const coverLink = book.locator("a.cover");
      const hasMouse = await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches);
      await coverLink.evaluate(element => element.scrollIntoView({ block: "center" }));
      if (hasMouse) {
        await expect(coverLink).not.toHaveClass(/tilted/);
        await expect(coverLink).toHaveCSS("transform", "none");
        await coverLink.hover();
        await expect(coverLink).not.toHaveCSS("transform", "none");
        await page.mouse.move(0, 0);
      } else {
        await expect(coverLink).toHaveClass(/tilted/);
        await expect(coverLink).not.toHaveCSS("transform", "none");
        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(coverLink).not.toHaveClass(/tilted/);
        await expect(coverLink).toHaveCSS("transform", "none");
        await book.scrollIntoViewIfNeeded();
      }

      // Each format goes to this locale's page on the book's site, tagged for its campaign reports.
      const actions = [
        { format: "read", selector: "a.action.read", label: text.book.read, url: edition.readUrl },
        { format: "listen", selector: "a.action.listen", label: text.book.listen, url: edition.listenUrl },
        // The cover is a link too, to the home page of this locale's site.
        { format: "cover", selector: "a.cover", label: "", url: edition.siteUrl },
        // So is the book's title in the description.
        { format: "title", selector: ".description a.title-link", label: locale === "en" ? "The Lords of the Clouds" : "Os Senhores das Nuvens", url: edition.siteUrl }
      ];
      for (const { format, selector, label, url } of actions) {
        const link = book.locator(selector);
        await expect(link).toHaveText(label);
        await expect(link).toHaveAttribute("target", "_blank");
        await expect(link).toHaveAttribute("rel", "noopener");
        const href = new URL((await link.getAttribute("href"))!);
        expect(`${href.origin}${href.pathname}`).toBe(url);
        expect(Object.fromEntries(href.searchParams)).toEqual({ ...BOOK_CAMPAIGN, utm_content: `feature_${format}_${locale}` });
      }
      // The two choices carry the same weight and are reachable with the keyboard, in order.
      const [read, listen] = [book.locator("a.action.read"), book.locator("a.action.listen")];
      expect((await read.boundingBox())!.height).toBeCloseTo((await listen.boundingBox())!.height, 0);
      await read.focus();
      await page.keyboard.press("Tab");
      await expect(listen).toBeFocused();

      if (FIREBASE_CONFIGURED && environment.firebaseConfig.measurementId) {
        // Following a link reports the click; the link itself opens without waiting for it.
        const loggedEvents = (name: string) => page.evaluate(event => ((window as any).dataLayer ?? [])
          .filter((entry: IArguments) => entry[0] === "event" && entry[1] === event)
          .map((entry: IArguments) => entry[2]), name);
        await expect.poll(() => loggedEvents("book_promo_view")).toContainEqual(
          expect.objectContaining({ placement: "feature", locale }));
        // (The test keeps the book's site from opening: a new tab would escape the fixture's blocking.)
        await listen.evaluate(anchor => anchor.addEventListener("click", event => event.preventDefault()));
        await listen.click();
        await expect.poll(() => loggedEvents("book_promo_click")).toContainEqual(
          expect.objectContaining({ placement: "feature", format: "listen", locale }));
      } else {
        // Without analytics, seeing the section sends nothing anywhere.
        await page.waitForTimeout(1200);
        expect(diagnostics.externalRequests.filter(r => /googleapis|googletagmanager/.test(r))).toEqual([]);
      }
    });

    test("deep links open the book section", async ({ page }) => {
      test.skip(!BOOK, "this build has no featured book");
      await openResume(page, locale);
      const section = page.locator("section#book");
      const title = section.locator("h1");
      // Once the scroll has ended on the section, its heading sits below the fixed header, not under it.
      const expectTitleClearOfHeader = async () => {
        await expect.poll(async () => Math.abs((await section.boundingBox())!.y)).toBeLessThan(2);
        const header = (await page.locator("app-header header").boundingBox())!;
        expect((await title.boundingBox())!.y).toBeGreaterThanOrEqual(header.y + header.height);
      };

      await openResume(page, locale, "#book");
      await expect(title).toBeInViewport();
      await expectTitleClearOfHeader();
      // Still part of the resume: the assistant button stays, and the header marks its Book link.
      await expect(page.locator("app-header .nav-container a.active")).toHaveAttribute("href", "#book");
      await expect(page.locator("app-header a[href='#book']")).toHaveAttribute("aria-current", "location");
      await expect(page.locator("app-assistant-launcher button.launcher")).not.toHaveClass(/hidden/);
      await page.goto(`/${locale}/book`);
      await expect(page).toHaveURL(new RegExp(`/${locale}/#book$`));
      await expect(title).toBeInViewport();
      await expectTitleClearOfHeader();
    });

    test("experience carousel navigates with buttons and swipe", async ({ page }) => {
      await openResume(page, locale);
      const experience = page.locator("section#experience");
      const navigation = experience.locator(isMobile(page) ? ".navigation-mobile" : ".navigation");
      const previous = navigation.locator("a.previous");
      const next = navigation.locator("a.next");
      const selected = experience.locator(".events-content li.selected");

      await experience.scrollIntoViewIfNeeded();
      await expect(navigation).toBeVisible();
      if (!isMobile(page)) {
        await expect(previous).toContainText(text.previous);
        await expect(next).toContainText(text.next);
      }
      await expect(next).toHaveClass(/disabled/);
      await expect(previous).not.toHaveClass(/disabled/);
      await expect(selected).toHaveCount(1);
      const newest = await selected.getAttribute("id");

      await previous.click();
      await expect(selected).toHaveCount(1);
      await expect(selected).not.toHaveAttribute("id", newest!);
      await expect(next).not.toHaveClass(/disabled/);

      await next.click();
      await expect(selected).toHaveAttribute("id", newest!);
      await expect(next).toHaveClass(/disabled/);

      await swipe(page, experience.locator(".middle-container"), "right");
      await expect(selected).not.toHaveAttribute("id", newest!);
      await swipe(page, experience.locator(".middle-container"), "left");
      await expect(selected).toHaveAttribute("id", newest!);
    });

    test("posts carousel paginates with buttons and swipe", async ({ page }) => {
      await openResume(page, locale);
      const posts = page.locator("section#posts");
      const previous = posts.locator(".navigation a.previous");
      const next = posts.locator(".navigation a.next");
      const start = posts.locator(".paginator .start");

      await posts.scrollIntoViewIfNeeded();
      await expect(previous).toHaveClass(/disabled/);
      await expect(next).not.toHaveClass(/disabled/);
      await expect(start).toHaveText("1");
      const firstTitle = await posts.locator("h2.title").first().innerText();
      const cards = posts.locator("app-posts-carousel li");
      const cardsPerPage = await cards.count();
      const totalPosts = Number(await posts.locator(".paginator > span").nth(2).innerText());

      // Record the animation classes Angular applies to the cards, and the most cards the list
      // ever holds at once: leaving cards must not linger next to the new page's cards.
      await page.evaluate(() => {
        const seen = new Set<string>();
        const list = document.querySelector("app-posts-carousel ol")!;
        (window as any).postAnimationClasses = seen;
        (window as any).maxPostCards = list.children.length;
        const record = (node: Node) => ["fade-in", "fade-out"]
          .forEach(name => (node as HTMLElement).classList?.contains(name) && seen.add(name));
        new MutationObserver(mutations => {
          mutations.forEach(mutation => {
            record(mutation.target);
            mutation.addedNodes.forEach(record);
          });
          (window as any).maxPostCards = Math.max((window as any).maxPostCards, list.children.length);
        }).observe(list, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
      });

      await next.click();
      await expect(start).not.toHaveText("1");
      await expect(previous).not.toHaveClass(/disabled/);
      await expect(posts.locator("h2.title").first()).not.toHaveText(firstTitle);
      // New cards fade in; the previous page's cards are removed at once, so the row never
      // holds both pages (which squeezed the cards and made the section jump on mobile).
      await expect(cards).toHaveCount(Math.min(cardsPerPage, totalPosts - cardsPerPage));
      expect(await page.evaluate(() => [...(window as any).postAnimationClasses].sort())).toEqual(["fade-in"]);
      expect(await page.evaluate(() => (window as any).maxPostCards)).toBeLessThanOrEqual(cardsPerPage);

      await previous.click();
      await expect(start).toHaveText("1");

      await swipe(page, posts.locator(".middle-container"), "left");
      await expect(start).not.toHaveText("1");
      await swipe(page, posts.locator(".middle-container"), "right");
      await expect(start).toHaveText("1");
    });

    test("contact form validates input client-side and never reaches Firebase", async ({ page, diagnostics }) => {
      await openResume(page, locale, "#contact");
      const form = page.locator("#contact form");
      const name = form.locator("input[name='name']");
      const email = form.locator("input[name='email']");
      const message = form.locator("textarea[name='message']");

      await expect(form.locator("input[type='submit']")).toHaveValue(text.send);

      await name.fill("R2-D2");
      await expect(form.getByText(text.invalidName)).toBeVisible();
      await name.fill("");
      await name.blur();
      await expect(form.getByText(text.requiredName)).toBeVisible();
      await expect(name).toHaveClass(/is-invalid/);

      await email.fill("not-an-email");
      await expect(form.getByText(text.invalidEmail)).toBeVisible();
      await email.fill("");
      await email.blur();
      await expect(form.getByText(text.requiredEmail)).toBeVisible();

      await message.fill("x");
      await message.fill("");
      await message.blur();
      await expect(form.getByText(text.requiredMessage)).toBeVisible();

      await name.fill("Playwright Test");
      await email.fill("playwright@example.com");
      await message.fill("Automated browser test - must never be delivered.");
      await expect(form.locator(".warnings small")).toHaveCount(0);
      await expect(form.locator(".is-invalid")).toHaveCount(0);

      if (!FIREBASE_CONFIGURED) {
        // Without a Firebase project (the committed environment), the form reports the failure at once.
        await form.locator("input[type='submit']").click();
        await expect(page.locator("#contact .feedback-container")).toHaveClass(/error/);
        await expect(form.locator(".recaptcha-notice")).toHaveCount(0);
        expect(diagnostics.blockedFirestoreRequests).toEqual([]);
        return;
      }

      // Submission path: Firestore traffic is intercepted and aborted by the fixture.
      await form.locator("input[type='submit']").click();
      await expect(form).toHaveClass(/loading/);
      await expect.poll(() => diagnostics.blockedFirestoreRequests.length).toBeGreaterThan(0);

      // With a reCAPTCHA site key, the write goes through App Check: reCAPTCHA (stubbed by the
      // fixture) issues a token that is exchanged for the App Check token Firestore sends along.
      const notice = form.locator(".recaptcha-notice");
      if (environment.recaptchaSiteKey) {
        await expect(notice).toBeVisible();
        await expect(notice.locator("a")).toHaveCount(2);
        expect(diagnostics.appCheckExchanges).toContain(RECAPTCHA_TOKEN);
        expect(diagnostics.firestoreAppCheckTokens).toContain(APP_CHECK_TOKEN);
      } else {
        await expect(notice).toHaveCount(0);
        expect(diagnostics.externalRequests.filter(r => r.includes("recaptcha"))).toEqual([]);
      }
    });
  });
}

/** window.scrollY right after clicking a header section link, sampled every 30ms. */
async function scrollPositionsAfterClicking(page: Page, section: string): Promise<number[]> {
  await openMobileMenuIfNeeded(page);
  return page.evaluate(async target => {
    const positions = [Math.round(window.scrollY)];
    document.querySelector<HTMLAnchorElement>(`app-header .nav-container a[href='#${target}']`)!.click();
    for (let i = 0; i < 20; i++) {
      await new Promise(resolve => setTimeout(resolve, 30));
      positions.push(Math.round(window.scrollY));
    }
    return positions;
  }, section);
}

test("header section links scroll smoothly between sections", async ({ page }) => {
  await openResume(page, "en", "#posts");
  await expectScrolledToSection(page, "posts");
  const positions = await scrollPositionsAfterClicking(page, "contact");
  // An animated scroll passes through intermediate positions; a jump shows only start and end.
  expect(new Set(positions).size).toBeGreaterThan(3);
  await expectScrolledToSection(page, "contact");
});

test("header section links jump without animation for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openResume(page, "en", "#posts");
  await expectScrolledToSection(page, "posts");
  const positions = await scrollPositionsAfterClicking(page, "contact");
  expect(new Set(positions).size).toBeLessThanOrEqual(2);
  await expectScrolledToSection(page, "contact");
});

test("mobile navigation opens and closes", async ({ page }) => {
  test.skip(!isMobile(page), "the collapsible menu only exists on narrow viewports");
  await openResume(page, "en");
  const toggle = page.locator("app-header .navbar-toggle fa-icon");
  const nav = page.locator("app-header .nav-container");

  await expect(toggle).toBeVisible();
  await expect(nav).toBeHidden();
  await toggle.click();
  await expect(nav).toBeVisible();
  await toggle.click();
  await expect(nav).toBeHidden();

  // The trigger is a named button the keyboard can reach: Enter opens, Escape closes and returns focus.
  const button = page.locator("app-header").getByRole("button", { name: "Menu", exact: true });
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button).toHaveAttribute("aria-controls", "site-nav");
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(nav).toBeVisible();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(page.locator("app-header .logo")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(nav.locator("a[href='#about']")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(nav).toBeHidden();
  await expect(button).toBeFocused();

  await toggle.click();
  await expect(nav).toBeVisible();
  // The book has an item of its own in the list, between Experiences and Posts.
  if (BOOK) {
    await expect(nav.locator("ul > li a[data-section]")).toHaveText(
      [TEXT.en.nav.about, TEXT.en.nav.experience, TEXT.en.nav.book, TEXT.en.nav.posts, TEXT.en.nav.contact, /AI Assistant/]);
    await nav.locator("a[href='#book']").click();
    await expect(nav).toBeHidden();
    await expect(page.locator("section#book")).toBeInViewport();
    await expect(nav.locator("a[href='#book']")).toHaveClass(/active/);
    await toggle.click();
  } else {
    await expect(nav.locator("a[href='#book']")).toHaveCount(0);
  }
  await nav.locator("a[href='#posts']").click();
  await expect(nav).toBeHidden();
  await expect(page.locator("section#posts")).toBeInViewport();
});

test("the open burger menu scrolls inside a short screen", async ({ page }) => {
  // A phone on its side, with the header fixed after some scrolling.
  await page.setViewportSize({ width: 667, height: 320 });
  await openResume(page, "en");
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect(page.locator("app-resume app-header")).toHaveClass(/sticky/);
  await page.locator("app-header .navbar-toggle fa-icon").click();
  const nav = page.locator("app-header .nav-container");
  await expect(nav).toBeVisible();

  const box = await nav.evaluate(element => ({
    bottom: element.getBoundingClientRect().bottom, scrollable: element.scrollHeight > element.clientHeight
  }));
  expect(box.bottom).toBeLessThanOrEqual(320);
  expect(box.scrollable).toBe(true);
  // The last item (the CV) can be scrolled into the viewport.
  const last = nav.locator("ul > li a").last();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
});

test("the More disclosure lists the other work and closes predictably", async ({ page }) => {
  test.skip(isMobile(page), "the burger menu lists these links directly");
  test.skip(!BOOK && !OWNER.sideProjectUrl, "this build has nothing under More");
  await openResume(page, "en");
  const more = page.locator("app-header").getByRole("button", { name: TEXT.en.nav.more, exact: true });
  const panel = page.locator("app-header #more-panel");

  await expect(more).toHaveText(TEXT.en.nav.more);
  await expect(more).toHaveAttribute("aria-expanded", "false");
  await expect(more).toHaveAttribute("aria-controls", "more-panel");
  await expect(panel).toBeHidden();
  // Plain site navigation: a list of links, not an ARIA menu.
  await expect(page.locator("app-header [role='menu'], app-header [role='menuitem']")).toHaveCount(0);

  // Hovering does not open it; the keyboard does.
  await more.hover();
  await expect(panel).toBeHidden();
  await more.focus();
  await page.keyboard.press("Enter");
  await expect(panel).toBeVisible();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  if (OWNER.sideProjectUrl) {
    await expect(panel.locator("a.side-project-link")).toBeVisible();
  }
  await page.keyboard.press("Tab");
  await expect(panel.locator("a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(more).toBeFocused();

  await page.keyboard.press("Space");
  await expect(panel).toBeVisible();
  await page.mouse.click(5, page.viewportSize()!.height - 5);
  await expect(panel).toBeHidden();

  // Tabbing past the last link closes it.
  await more.click();
  await panel.locator("a, button").last().focus();
  await page.keyboard.press("Tab");
  await expect(panel).toBeHidden();

  if (BOOK) {
    await more.click();
    await panel.getByRole("link", { name: TEXT.en.nav.book }).click();
    await expect(panel).toBeHidden();
    await expect(page).toHaveURL(/\/en\/#book$/);
    await expect(page.locator("section#book")).toBeInViewport();
    // The section in view is inside More: the button shows it, the link carries aria-current.
    await expect(more).toHaveClass(/current/);
    await expect(page.locator("app-header a[href='#book']")).toHaveAttribute("aria-current", "location");
  }
});

// The widths around the old 1025-1094px gap, the burger-menu threshold and the plan's checklist.
for (const locale of LOCALES) {
  test(`${locale} header stays on one row at every width`, async ({ page }) => {
    test.skip(isMobile(page), "resizes a desktop window");
    for (const width of [320, 375, 768, 1024, 1025, 1060, 1094, 1095, 1199, 1200, 1280, 1399, 1400, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await openResume(page, locale);
      const layout = await page.evaluate(() => {
        const box = (selector: string) => document.querySelector(`app-header ${selector}`)?.getBoundingClientRect();
        const visible = [...document.querySelectorAll<HTMLElement>("app-header .item, app-header .navbar-toggle, app-header .logo, app-header .language-container a")]
          .filter(element => element.offsetParent !== null)
          .map(element => element.getBoundingClientRect());
        return {
          header: box("header")!.height,
          logo: box(".logo")!,
          language: box(".language-container")!,
          tops: visible.map(rect => rect.top + rect.height / 2),
          right: Math.max(...visible.map(rect => rect.right)),
          left: Math.min(...visible.map(rect => rect.left)),
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          compact: !!document.querySelector("app-header header.mobile")
        };
      });
      const label = `${locale} at ${width}px`;
      expect(layout.compact, label).toBe(width <= 1024);
      expect(layout.overflow, label).toBeLessThanOrEqual(0);
      expect(layout.header, label).toBeLessThanOrEqual(76);
      // Every visible control shares the row and stays inside the viewport.
      expect(Math.max(...layout.tops) - Math.min(...layout.tops), label).toBeLessThanOrEqual(12);
      expect(layout.left, label).toBeGreaterThanOrEqual(0);
      expect(layout.right, label).toBeLessThanOrEqual(width);
    }
  });
}

test("desktop navigation is always expanded", async ({ page }) => {
  test.skip(isMobile(page), "desktop-only layout");
  await openResume(page, "en");
  await expect(page.locator("app-header .nav-container")).toBeVisible();
  await expect(page.locator("app-header .navbar-toggle")).toHaveCount(0);
  // The section in view is marked for assistive technology, not only by color.
  await page.locator("app-header a[href='#about']").click();
  await expect(page.locator("app-header a[href='#about']")).toHaveAttribute("aria-current", "location");
  await expect(page.locator("app-header [aria-current='location']")).toHaveCount(1);
});

test("posts carousel keeps showing posts when a resize changes the cards per page", async ({ page }) => {
  test.skip(isMobile(page), "resizes a desktop window across the 2/3-cards breakpoint");
  // 1094px fits two post cards per page, 1095px fits three.
  await page.setViewportSize({ width: 1094, height: 900 });
  await openResume(page, "en");
  const posts = page.locator("section#posts");
  const cards = posts.locator("app-posts-carousel li");
  const titles = posts.locator("app-posts-carousel h2.title");
  const next = posts.locator(".navigation a.next");
  const start = posts.locator(".paginator .start");
  const end = posts.locator(".paginator .end");
  const total = Number(await posts.locator(".paginator > span").nth(2).innerText());
  const resize = async (width: number) => {
    await page.setViewportSize({ width, height: 900 });
    await page.waitForTimeout(200); // the carousel's resize handler is debounced
  };
  await posts.scrollIntoViewIfNeeded();
  await expect(cards).toHaveCount(2);

  // From the last page, widening must not page past the last post (it used to leave the
  // section empty with "13 - 9 of 9 posts" and both buttons enabled). The first post on screen
  // stays on screen; whether the new page is also the last one depends on the post count.
  while (!(await next.getAttribute("class"))?.includes("disabled")) {
    await next.click();
  }
  const lastPageFirstPost = Number(await start.innerText());
  await resize(1095);
  await expect(cards).not.toHaveCount(0);
  const newStart = Number(await start.innerText());
  const newEnd = Number(await end.innerText());
  expect(newStart).toBeLessThanOrEqual(lastPageFirstPost);
  expect(newEnd).toBeGreaterThanOrEqual(lastPageFirstPost);
  expect(newEnd).toBeLessThanOrEqual(total);
  if (newEnd === total) {
    await expect(next).toHaveClass(/disabled/);
  } else {
    await expect(next).not.toHaveClass(/disabled/);
  }

  // From a middle page, the first post on screen stays on screen after the resize.
  await resize(1094);
  await openResume(page, "en");
  await posts.scrollIntoViewIfNeeded();
  await next.click();
  await next.click();
  await expect(start).toHaveText("5");
  const firstTitle = await titles.first().innerText();
  await resize(1095);
  await expect(cards).toHaveCount(3);
  await expect(titles.filter({ hasText: firstTitle })).toHaveCount(1);
  await resize(1094);
  await expect(cards).toHaveCount(2);
  await expect(titles.filter({ hasText: firstTitle })).toHaveCount(1);
});

for (const locale of LOCALES as readonly Locale[]) {
  test(`${locale} unknown routes render the lazy 404 page`, async ({ page }) => {
    await page.goto(`/${locale}/this/route/does-not-exist`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/page-not-found$`));
    await expect(page.locator("app-page-not-found .page-not-found-text")).toHaveText("404");
    // The caveman CSS animations run (their @keyframes must resolve under Angular's style scoping).
    await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0);
    await expect(page.getByRole("link", { name: "Go back to Home Page." })).toBeVisible();
    await expect(page.locator("app-resume")).toHaveCount(0);
  });
}

test("share button uses the Web Share API when the browser supports it", async ({ page }) => {
  await openResume(page, "en");
  // Share is a button of the burger-menu header, and an action inside More on wide screens.
  const shareButton = page.locator(isMobile(page) ? "app-header .share-container fa-icon" : "app-header button.share");
  if (!(await page.evaluate(() => typeof navigator.share === "function"))) {
    await expect(shareButton).toHaveCount(0);
  }

  await page.addInitScript(() => {
    (window as any).sharedPayloads = [];
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => { (window as any).sharedPayloads.push(data); }
    });
  });
  await openResume(page, "en");
  if (!isMobile(page)) {
    await page.locator("app-header .more-toggle").click();
  }
  await expect(shareButton).toBeVisible();
  await shareButton.click();
  await expect.poll(() => page.evaluate(() => (window as any).sharedPayloads)).toEqual([
    expect.objectContaining({ title: `Live Resume - ${OWNER.name}`, url: OWNER.siteUrl })
  ]);
});

// Server contract shared by e2e/serve.mjs and the Docker image (docker/nginx.conf). Uses the
// HTTP request API rather than a page, so deliberate 404s don't count as failed page requests.
test.describe("static server", () => {
  for (const locale of LOCALES) {
    test(`/${locale} redirects to /${locale}/ and app routes get the ${locale} shell`, async ({ request }) => {
      const redirect = await request.get(`/${locale}`, { maxRedirects: 0 });
      expect(redirect.status()).toBe(301);
      expect(new URL(redirect.headers()["location"], "http://placeholder").pathname).toBe(`/${locale}/`);

      const shell = await request.get(`/${locale}/some/client/route`);
      expect(shell.status()).toBe(200);
      const html = await shell.text();
      expect(html).toContain(`<base href="/${locale}/">`);
      expect(html).toContain(`lang="${locale}"`);
    });

    test(`missing ${locale} files are 404s, not the app shell`, async ({ request }) => {
      expect((await request.get(`/${locale}/missing-file.js`)).status()).toBe(404);
      expect((await request.get(`/${locale}/assets/missing.png`)).status()).toBe(404);
    });
  }

  test("nothing but robots.txt and sitemap.xml is served outside the locale prefixes", async ({ request }) => {
    for (const path of ["/", "/index.html", "/fr/", "/enx/"]) {
      expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
    }
  });
});

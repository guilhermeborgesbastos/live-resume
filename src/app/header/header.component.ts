import { AfterViewInit, Component, DestroyRef, ElementRef, HostListener, Input, LOCALE_ID, ViewChild, inject } from "@angular/core";
import { faBars, faChevronDown, faCloudDownloadAlt, faExternalLinkAlt, faShareAlt } from "@fortawesome/free-solid-svg-icons";
import { FaIconComponent } from "@fortawesome/angular-fontawesome";
import { Router, RouterLink } from "@angular/router";
import { environment } from "../../environments/environment";
import { bookEdition } from "../book/book-promo";

/** localStorage key set once the Ask AI link has played its first-visit animation. */
const ASSISTANT_INTRO_KEY = "live-resume.assistantIntroSeen";
/** Wait for the page to settle before drawing attention to the link. */
const ASSISTANT_INTRO_DELAY = 1200;
/** Matches the `assistant-intro-pill` animation in header.component.scss. */
const ASSISTANT_INTRO_DURATION = 2600;
/**
 * Up to 1024px the header is the burger menu. Keep in step with the media queries in
 * header.component.responsivity.scss and the header wrappers of the resume and assistant pages.
 */
const COMPACT_QUERY = "(max-width: 1024px)";

/**
 * The site header. Wide screens show the resume sections in a row, other work behind the More
 * disclosure, then Ask AI, the CV and the language switch. Phones and tablets keep the burger
 * menu: one list of every destination, toggled by the bars icon.
 */
@Component({
    selector: "app-header",
    templateUrl: "./header.component.html",
    styleUrls: ["./header.component.scss", "./header.component.mobile.scss", "./header.component.responsivity.scss"],
    imports: [FaIconComponent, RouterLink]
})
export class HeaderComponent implements AfterViewInit {
  readonly locale = inject(LOCALE_ID);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly compactQuery = window.matchMedia(COMPACT_QUERY);

  /** The section in view on the resume, or "assistant" on the assistant page. */
  @Input() activeSection: string | null | undefined;

  /** The burger-menu layout is showing. */
  compact = this.compactQuery.matches;
  menuOpen = false;
  moreOpen = false;
  assistantIntro = false;

  readonly brand = environment.personal.brand;
  readonly cvFile = environment.personal.cvFile;
  readonly sideProjectUrl = environment.personal.sideProjectUrl;
  readonly hasBook = !!bookEdition(this.locale);
  // The Share action exists only where the browser can share.
  readonly canShare = typeof navigator.share === "function";

  readonly faBars = faBars;
  readonly faChevronDown = faChevronDown;
  readonly faShareAlt = faShareAlt;
  readonly faCloudDownloadAlt = faCloudDownloadAlt;
  readonly faExternalLinkAlt = faExternalLinkAlt;

  @ViewChild("menuToggle") menuToggle?: ElementRef<HTMLElement>;
  @ViewChild("moreToggle") moreToggle?: ElementRef<HTMLElement>;
  @ViewChild("moreGroup") moreGroup?: ElementRef<HTMLElement>;

  constructor() {
    const onChange = () => {
      this.compact = this.compactQuery.matches;
      this.closeMenus();
    };
    this.compactQuery.addEventListener("change", onChange);
    this.destroyRef.onDestroy(() => this.compactQuery.removeEventListener("change", onChange));
  }

  /** Whether the wide layout has anything to put under More (Share lives there too). */
  readonly showMore = this.hasBook || !!this.sideProjectUrl || this.canShare;

  ngAfterViewInit() {
    this.introduceAssistantLink();
  }

  /** `aria-current` for a resume section link. */
  current(section: string): "location" | null {
    return this.activeSection === section ? "location" : null;
  }

  /*
   * On a visitor's first visit, briefly highlight the Ask AI link so it gets noticed. It only
   * plays where the link is on screen (the wide layout; the burger menu hides it) and not on the
   * assistant page itself, and it plays once per browser.
  */
  private introduceAssistantLink() {
    if (this.hasFlag(ASSISTANT_INTRO_KEY)) {
      return;
    }
    let end: ReturnType<typeof setTimeout> | undefined;
    // Checked when it would play: the layout may have changed since startup.
    const start = setTimeout(() => {
      if (this.compact || this.isAssistantRoute()) {
        return;
      }
      this.assistantIntro = true;
      this.setFlag(ASSISTANT_INTRO_KEY);
      end = setTimeout(() => this.assistantIntro = false, ASSISTANT_INTRO_DURATION);
    }, ASSISTANT_INTRO_DELAY);
    this.destroyRef.onDestroy(() => {
      clearTimeout(start);
      clearTimeout(end);
    });
  }

  private hasFlag(key: string): boolean {
    try {
      return localStorage.getItem(key) !== null;
    } catch {
      return false;
    }
  }

  private setFlag(key: string) {
    try {
      localStorage.setItem(key, "1");
    } catch {
      // Storage blocked (e.g. some private windows): the animation may play again next visit.
    }
  }

  toggleMenu() {
    this.menuOpen = !this.menuOpen;
  }

  toggleMore() {
    this.moreOpen = !this.moreOpen;
  }

  closeMenus() {
    this.menuOpen = false;
    this.moreOpen = false;
  }

  /** Escape closes More or the burger menu and hands focus back to the button that opened it. */
  @HostListener("document:keydown.escape")
  onEscape() {
    if (this.moreOpen) {
      this.moreOpen = false;
      this.moreToggle?.nativeElement.focus();
    } else if (this.menuOpen) {
      this.menuOpen = false;
      this.menuToggle?.nativeElement.focus();
    }
  }

  /** A click outside closes More. */
  @HostListener("document:click", ["$event"])
  onDocumentClick(event: MouseEvent) {
    if (this.moreOpen && !this.moreGroup?.nativeElement.contains(event.target as Node)) {
      this.moreOpen = false;
    }
  }

  /** Tabbing out of More closes it, so its links never linger over the page. */
  onMoreFocusOut(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (this.moreOpen && next && !this.moreGroup?.nativeElement.contains(next)) {
      this.moreOpen = false;
    }
  }

  /*
   * On the resume the section links are plain #fragment anchors. Elsewhere (the assistant page)
   * they would resolve against the base href and reload the app, so navigate inside the SPA
   * instead, which keeps the assistant conversation.
  */
  onSectionLink(event: MouseEvent, section: string | null) {
    this.closeMenus();
    if (!this.isResumeRoute()) {
      event.preventDefault();
      this.router.navigate(["/"], section ? { fragment: section } : {});
    }
  }

  // The language links load the other locale's build, on the same page.
  localeHref(language: string): string {
    return this.isAssistantRoute() ? `/${language}/assistant` : `/${language}/index.html`;
  }

  private currentPath(): string {
    return this.router.url.split(/[?#]/)[0];
  }

  private isResumeRoute(): boolean {
    return this.currentPath() === "/";
  }

  private isAssistantRoute(): boolean {
    return this.currentPath() === "/assistant";
  }

  async share() {
    this.closeMenus();
    try {
      await navigator.share({
        title: `Live Resume - ${environment.personal.name}`,
        text: environment.personal.pitch,
        url: environment.personal.siteUrl
      });
    } catch (error) {
      console.log("You app is not shared, reason: ", error);
    }
  }
}

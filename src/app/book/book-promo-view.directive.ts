import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from "@angular/core";
import { BookPlacement, BookPromoService } from "./book-promo";

/** How much of the promotion must be on screen, and for how long, to count as seen. */
const VISIBLE_RATIO = 0.5;
const VISIBLE_TIME = 1000;

/**
 * Reports a book promotion as viewed once it has stayed at least half visible for a second, in a
 * tab the visitor is looking at: time in a background tab does not count, and the second starts
 * over when the tab comes back.
 */
@Directive({ selector: "[appBookPromoView]" })
export class BookPromoViewDirective implements OnInit, OnDestroy {
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private readonly promo = inject(BookPromoService);

  @Input({ required: true }) appBookPromoView: BookPlacement;

  private observer?: IntersectionObserver;
  private timer?: ReturnType<typeof setTimeout>;
  private onScreen = false;
  private readonly onVisibilityChange = () => this.restartTimer();

  ngOnInit(): void {
    if (typeof IntersectionObserver === "undefined") {
      return;
    }
    // Scrolling past the promotion must not trigger change detection.
    this.zone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(([entry]) => {
        this.onScreen = entry.intersectionRatio >= VISIBLE_RATIO;
        this.restartTimer();
      }, { threshold: VISIBLE_RATIO });
      this.observer.observe(this.element.nativeElement);
      document.addEventListener("visibilitychange", this.onVisibilityChange);
    });
  }

  private restartTimer(): void {
    clearTimeout(this.timer);
    if (this.onScreen && document.visibilityState === "visible") {
      this.timer = setTimeout(() => {
        this.promo.view(this.appBookPromoView);
        this.stop();
      }, VISIBLE_TIME);
    }
  }

  private stop(): void {
    clearTimeout(this.timer);
    this.observer?.disconnect();
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
  }

  ngOnDestroy(): void {
    this.stop();
  }
}

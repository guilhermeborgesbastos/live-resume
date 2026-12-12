import { Directive, ElementRef, Input, NgZone, OnDestroy, OnInit, inject } from "@angular/core";
import { BookPlacement, BookPromoService } from "./book-promo";

/** How much of the promotion must be on screen, and for how long, to count as seen. */
const VISIBLE_RATIO = 0.5;
const VISIBLE_TIME = 1000;

/** Reports a book promotion as viewed once it has stayed at least half visible for a second. */
@Directive({ selector: "[appBookPromoView]" })
export class BookPromoViewDirective implements OnInit, OnDestroy {
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);
  private readonly promo = inject(BookPromoService);

  @Input({ required: true }) appBookPromoView: BookPlacement;

  private observer?: IntersectionObserver;
  private timer?: ReturnType<typeof setTimeout>;

  ngOnInit(): void {
    if (typeof IntersectionObserver === "undefined") {
      return;
    }
    // Scrolling past the promotion must not trigger change detection.
    this.zone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(([entry]) => {
        clearTimeout(this.timer);
        if (entry.intersectionRatio >= VISIBLE_RATIO) {
          this.timer = setTimeout(() => {
            this.promo.view(this.appBookPromoView);
            this.observer?.disconnect();
          }, VISIBLE_TIME);
        }
      }, { threshold: VISIBLE_RATIO });
      this.observer.observe(this.element.nativeElement);
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.observer?.disconnect();
  }
}

import { Directive, ElementRef, NgZone, OnDestroy, OnInit, inject } from "@angular/core";

/** A mouse turns the cover by hovering it (see the component's styles). */
const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
/** The class the styles turn the cover on. */
export const TILTED_CLASS = "tilted";
/** The cover turns while at least half of it is inside the middle 70% of the screen's height. */
const VISIBLE_RATIO = 0.5;
const ROOT_MARGIN = "-15% 0px -15% 0px";

/**
 * Without a mouse there is no hover, so the cover turns when the visitor scrolls it into the
 * middle of the screen and lies flat again when it leaves.
 */
@Directive({ selector: "[appBookCoverTilt]" })
export class BookCoverTiltDirective implements OnInit, OnDestroy {
  private readonly element = inject(ElementRef<HTMLElement>);
  private readonly zone = inject(NgZone);

  private observer?: IntersectionObserver;

  ngOnInit(): void {
    if (typeof IntersectionObserver === "undefined" || window.matchMedia(HOVER_QUERY).matches) {
      return;
    }
    // Scrolling past the cover must not trigger change detection.
    this.zone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(([entry]) => {
        this.element.nativeElement.classList.toggle(TILTED_CLASS, entry.intersectionRatio >= VISIBLE_RATIO);
      }, { threshold: VISIBLE_RATIO, rootMargin: ROOT_MARGIN });
      this.observer.observe(this.element.nativeElement);
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }
}

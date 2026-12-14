import { Component } from "@angular/core";
import { TestBed, fakeAsync, tick } from "@angular/core/testing";
import { BookPlacement, BookPromoService } from "./book-promo";
import { BookPromoViewDirective } from "./book-promo-view.directive";

@Component({
  template: `<div [appBookPromoView]="placement"></div>`,
  imports: [BookPromoViewDirective]
})
class HostComponent {
  readonly placement = BookPlacement.Feature;
}

describe("book promotion view", () => {
  const NativeObserver = window.IntersectionObserver;
  let report: (ratio: number) => void;
  let visibility: DocumentVisibilityState;
  let view: jasmine.Spy;

  const setVisibility = (state: DocumentVisibilityState) => {
    visibility = state;
    document.dispatchEvent(new Event("visibilitychange"));
  };

  beforeEach(() => {
    visibility = "visible";
    spyOnProperty(document, "visibilityState").and.callFake(() => visibility);
    (window as any).IntersectionObserver = class {
      constructor(callback: (entries: Partial<IntersectionObserverEntry>[]) => void) {
        report = ratio => callback([{ intersectionRatio: ratio }]);
      }
      observe() { /* the test reports intersections itself */ }
      disconnect() { /* nothing to release */ }
    };
    view = jasmine.createSpy("view");
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: BookPromoService, useValue: { view } }]
    });
    TestBed.createComponent(HostComponent).detectChanges();
  });

  afterEach(() => (window as any).IntersectionObserver = NativeObserver);

  it("reports a view after a second half on screen", fakeAsync(() => {
    report(0.6);
    tick(999);
    expect(view).not.toHaveBeenCalled();
    tick(1);
    expect(view).toHaveBeenCalledOnceWith(BookPlacement.Feature);
  }));

  it("does not report a promotion that scrolled away within the second", fakeAsync(() => {
    report(0.6);
    tick(500);
    report(0.1);
    tick(2000);
    expect(view).not.toHaveBeenCalled();
  }));

  it("does not count time in a background tab", fakeAsync(() => {
    setVisibility("hidden");
    report(0.6);
    tick(5000);
    expect(view).not.toHaveBeenCalled();

    // Back in front: the second starts over.
    setVisibility("visible");
    tick(999);
    expect(view).not.toHaveBeenCalled();
    tick(1);
    expect(view).toHaveBeenCalledTimes(1);
  }));

  it("starts the second over when the tab is hidden part-way", fakeAsync(() => {
    report(0.6);
    tick(700);
    setVisibility("hidden");
    tick(5000);
    setVisibility("visible");
    tick(700);
    expect(view).not.toHaveBeenCalled();
    tick(300);
    expect(view).toHaveBeenCalledTimes(1);
  }));
});

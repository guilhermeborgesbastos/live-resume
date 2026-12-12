import { DestroyRef, inject, Injectable, Injector, NgZone } from "@angular/core";
import { ActivatedRouteSnapshot, NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs/operators";
import { environment } from "../../environments/environment";
import { FIREBASE_APP, FIREBASE_CONFIGURED } from "./firebase";

/**
 * Google Analytics for Firebase: initializes analytics (which records the page view) and
 * logs a `screen_view` event for every router navigation. Other code reports its own events
 * through `logEvent`.
 */
@Injectable({ providedIn: "root" })
export class AnalyticsService {

  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly destroyRef = inject(DestroyRef);
  // The Firebase app is created only when analytics actually starts.
  private readonly injector = inject(Injector);

  private started = false;
  // Resolves once the SDK has loaded; null where analytics is not supported.
  private log?: Promise<((name: string, params: Record<string, string>) => void) | null>;

  start(): void {
    if (this.started || !FIREBASE_CONFIGURED || !environment.firebaseConfig.measurementId) {
      return;
    }
    this.started = true;
    const app = this.injector.get(FIREBASE_APP);

    // Analytics schedules its own timers; keep them from triggering change detection.
    this.log = this.zone.runOutsideAngular(async () => {
      const { getAnalytics, isSupported, logEvent } = await import("firebase/analytics");
      if (!(await isSupported())) {
        return null;
      }
      const analytics = getAnalytics(app);
      const logScreen = (url: string) => logEvent(analytics, "screen_view", {
        firebase_screen: url,
        firebase_screen_class: this.screenClass(this.router.routerState.snapshot.root)
      });

      // The initial navigation may already have finished while the SDK was loading.
      if (this.router.navigated) {
        logScreen(this.router.url);
      }
      const subscription = this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe(event => logScreen(event.urlAfterRedirects));
      this.destroyRef.onDestroy(() => subscription.unsubscribe());
      return (name: string, params: Record<string, string>) => logEvent(analytics, name, params);
    });
  }

  /**
   * Logs a custom event. It returns at once and never throws: without analytics (no Firebase
   * project, an unsupported browser, a blocked SDK) the event is dropped.
   */
  logEvent(name: string, params: Record<string, string>): void {
    this.log?.then(log => log?.(name, params)).catch(() => undefined);
  }

  private screenClass(route: ActivatedRouteSnapshot): string {
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.component?.name || "AppComponent";
  }
}

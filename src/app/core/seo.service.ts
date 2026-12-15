import { DOCUMENT } from "@angular/common";
import { LOCALE_ID, Injectable, inject } from "@angular/core";
import { Meta } from "@angular/platform-browser";
import { NavigationEnd, Router } from "@angular/router";
import { filter } from "rxjs/operators";
import { environment } from "../../environments/environment";
import { RobotsPolicy, SeoOwner, SeoRoute, canonicalUrl, pageSeo, robotsPolicy, seoRoute } from "./seo";

const OWNER: SeoOwner = environment.personal;

/**
 * Keeps the tags a crawler reads in step with the route. The built index.html already describes
 * the resume (scripts/seo.mjs); this corrects the canonical address and the robots rule on the
 * other routes, which are served the same file, and sets the resume's description.
 */
@Injectable({ providedIn: "root" })
export class SeoService {
  private readonly document = inject(DOCUMENT);
  private readonly meta = inject(Meta);
  private readonly router = inject(Router);
  private readonly locale = inject(LOCALE_ID);

  start(): void {
    this.meta.updateTag({ name: "description", content: pageSeo(OWNER, this.locale).description });
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(event => this.apply(seoRoute(event.urlAfterRedirects)));
  }

  private apply(route: SeoRoute): void {
    const policy = robotsPolicy(route);
    this.meta.updateTag({ name: "robots", content: policy });
    // A page kept out of search has no address to consolidate on.
    this.setCanonical(policy === RobotsPolicy.Index ? canonicalUrl(OWNER.siteUrl, this.locale, route) : null);
  }

  private setCanonical(url: string | null): void {
    let link = this.document.head.querySelector<HTMLLinkElement>("link[rel='canonical']");
    if (!url) {
      link?.remove();
      return;
    }
    if (!link) {
      link = this.document.createElement("link");
      link.rel = "canonical";
      this.document.head.appendChild(link);
    }
    link.href = url;
  }
}

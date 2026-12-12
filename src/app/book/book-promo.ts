import { LOCALE_ID, inject, Injectable } from "@angular/core";
import { environment } from "../../environments/environment";
import { AnalyticsService } from "../core/analytics.service";

/** One language's destinations and cover (environment `personal.book.<locale>`). */
export interface BookEdition {
  /** Where the free reading copy is requested. */
  readonly readUrl: string;
  /** Where the free audiobook plays. */
  readonly listenUrl: string;
  /** The cover image, under src/. */
  readonly cover: string;
}

export type BookSettings = Readonly<Record<string, BookEdition>>;

/** Where on the page the book is promoted. */
export enum BookPlacement {
  Welcome = "welcome",
  Feature = "feature"
}

export enum BookFormat {
  Read = "read",
  Listen = "listen"
}

export enum BookPromoEvent {
  /** A placement stayed at least half visible for a second; once per placement per page load. */
  View = "book_promo_view",
  /** A link to the book's site was activated. */
  Click = "book_promo_click",
  /** The welcome link that scrolls to the section: discovery inside the page, not an outbound click. */
  AnchorClick = "book_anchor_click"
}

const CAMPAIGN = { utm_source: "live_resume", utm_medium: "referral", utm_campaign: "book_coauthor" };

/** The edition for a locale; English when the locale has none, undefined when no book is set. */
export function bookEdition(locale: string, book: BookSettings | null | undefined = environment.personal.book): BookEdition | undefined {
  return book?.[locale] ?? book?.["en"];
}

/** A destination tagged for the book site's campaign reports, e.g. `utm_content=feature_read_en`. */
export function campaignUrl(url: string, placement: BookPlacement, format: BookFormat, locale: string): string {
  const tagged = new URL(url);
  Object.entries({ ...CAMPAIGN, utm_content: `${placement}_${format}_${locale}` })
    .forEach(([name, value]) => tagged.searchParams.set(name, value));
  return tagged.toString();
}

/** Reports the book promotion to analytics. Nothing here waits, throws or holds a link back. */
@Injectable({ providedIn: "root" })
export class BookPromoService {
  private readonly analytics = inject(AnalyticsService);
  private readonly locale = inject(LOCALE_ID);
  private readonly viewed = new Set<BookPlacement>();

  view(placement: BookPlacement): void {
    if (!this.viewed.has(placement)) {
      this.viewed.add(placement);
      this.analytics.logEvent(BookPromoEvent.View, { placement, locale: this.locale });
    }
  }

  click(placement: BookPlacement, format: BookFormat): void {
    this.analytics.logEvent(BookPromoEvent.Click, { placement, format, locale: this.locale });
  }

  anchorClick(placement: BookPlacement): void {
    this.analytics.logEvent(BookPromoEvent.AnchorClick, { placement, locale: this.locale });
  }
}

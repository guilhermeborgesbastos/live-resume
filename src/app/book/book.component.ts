import { Component, LOCALE_ID, inject } from "@angular/core";
import { FaIconComponent } from "@fortawesome/angular-fontawesome";
import { faBookOpen, faHeadphones } from "@fortawesome/free-solid-svg-icons";
import { BookFormat, BookPlacement, BookPromoService, bookEdition, campaignUrl } from "./book-promo";
import { BookCoverTiltDirective } from "./book-cover-tilt.directive";
import { BookPromoViewDirective } from "./book-promo-view.directive";

/**
 * The featured book: cover (a link to the book's site), what it is about and the two free ways to get it (read or listen),
 * each on the book's own site. Renders nothing when the environment has no `personal.book`.
 */
@Component({
    selector: "app-book",
    templateUrl: "./book.component.html",
    styleUrls: ["./book.component.scss", "./book.component.responsivity.scss"],
    imports: [FaIconComponent, BookPromoViewDirective, BookCoverTiltDirective]
})
export class BookComponent {
  private readonly locale = inject(LOCALE_ID);
  private readonly promo = inject(BookPromoService);

  readonly placement = BookPlacement.Feature;
  readonly format = BookFormat;
  readonly faBookOpen = faBookOpen;
  readonly faHeadphones = faHeadphones;

  readonly edition = bookEdition(this.locale);
  readonly siteUrl = this.edition && campaignUrl(this.edition.siteUrl, this.placement, BookFormat.Cover, this.locale);
  readonly titleUrl = this.edition && campaignUrl(this.edition.siteUrl, this.placement, BookFormat.Title, this.locale);
  readonly readUrl = this.edition && campaignUrl(this.edition.readUrl, this.placement, BookFormat.Read, this.locale);
  readonly listenUrl = this.edition && campaignUrl(this.edition.listenUrl, this.placement, BookFormat.Listen, this.locale);

  onClick(format: BookFormat): void {
    this.promo.click(this.placement, format);
  }
}

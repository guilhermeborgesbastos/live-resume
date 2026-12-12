import { Component, LOCALE_ID, inject } from "@angular/core";
import { FaIconComponent } from "@fortawesome/angular-fontawesome";
import { faBookOpen } from "@fortawesome/free-solid-svg-icons";
import { environment } from '../../environments/environment';
import { WelcomeBackgroundComponent } from "./welcome-background/welcome-background.component";
import { WelcomeDialogComponent } from "./welcome-dialog/welcome-dialog.component";
import { BookPlacement, BookPromoService, bookEdition } from "../book/book-promo";
import { BookPromoViewDirective } from "../book/book-promo-view.directive";

@Component({
    selector: "app-welcome",
    templateUrl: "./welcome.component.html",
    styleUrls: ["./welcome.component.css", "./welcome-component.responsivity.css"],
    imports: [WelcomeBackgroundComponent, WelcomeDialogComponent, FaIconComponent, BookPromoViewDirective]
})

export class WelcomeComponent {

  private readonly promo = inject(BookPromoService);

  // The link to the featured book section; hidden when the environment has no book.
  readonly hasBook = !!bookEdition(inject(LOCALE_ID));
  readonly placement = BookPlacement.Welcome;
  readonly faBookOpen = faBookOpen;

  onBookLink(): void {
    this.promo.anchorClick(this.placement);
  }

  get characterIllustration(): string {
    return environment.personal.caricature;
  }

  get characterName(): string {
    return environment.personal.name;
  }

}

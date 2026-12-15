import { Component, OnInit, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { AnalyticsService } from "./core/analytics.service";
import { SeoService } from "./core/seo.service";

@Component({
    selector: "app-root",
    templateUrl: "./app.component.html",
    styleUrls: ["./app.component.css"],
    imports: [RouterOutlet]
})
export class AppComponent implements OnInit {
  private analyticsService = inject(AnalyticsService);
  private seoService = inject(SeoService);

  ngOnInit(): void {
    this.analyticsService.start();
    // The static tags (keywords, author, viewport, charset) are in index.html; the router sets the title.
    this.seoService.start();
  }
}

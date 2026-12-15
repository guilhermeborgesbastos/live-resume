import { LOCALE_ID, NgModule, inject } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { ResumeComponent } from "./resume/resume.component";
import { environment } from "../environments/environment";
import { pageSeo } from "./core/seo";

const OWNER_NAME = environment.personal.name;

// The resume is the root; section paths redirect to its fragments. "/assistant" is the lazy CV
// assistant page; any other URL is rendered as "page-not-found".
const routes: Routes = [
  // The resume's title is this language's `personal.seo` title, the same one the built <head> carries.
  { path: "", component: ResumeComponent, title: () => pageSeo(environment.personal, inject(LOCALE_ID)).title },
  {
    path: "assistant",
    loadComponent: () => import("./assistant/pages/assistant-page/assistant-page.component").then(m => m.AssistantPageComponent),
    title: $localize`:assistant@@assistant.page.title:AI Assistant - ${OWNER_NAME}:ownerName:`
  },
  { path: "about", redirectTo: "/#about"},
  { path: "experience", redirectTo: "/#experience"},
  { path: "experiences", redirectTo: "/#experience"},
  { path: "book", redirectTo: "/#book"},
  { path: "posts", redirectTo: "/#posts"},
  { path: "contact", redirectTo: "/#contact"},
  { path: "**", redirectTo: "/page-not-found" }
];

@NgModule({
  imports: [ RouterModule.forRoot(
    routes,
    {
      // In order to get anchor / fragment scrolling to work at all, we need to
      // enable it on the router.
      anchorScrolling: "enabled",

      // Once the above is enabled, the fragment link will only work on the
      // first click. This is because, by default, the Router ignores requests
      // to navigate to the SAME URL that is currently rendered. Unfortunately,
      // the fragment scrolling is powered by Navigation Events. As such, we
      // have to tell the Router to re-trigger the Navigation Events even if we
      // are navigating to the same URL.
      onSameUrlNavigation: "reload"
    }
  )],
  exports: [ RouterModule ]
})

export class AppRoutingModule { }

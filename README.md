> [切换到中文版](https://github.com/guilhermeborgesbastos/live-resume/blob/master/README-ZH.md)

<h1 align="center">
  <br>
  The Ultimate Personal Web Resume📃
  <br>
</h1>

<div align="center">
  
[![Open Source Love svg2](https://badges.frapsoft.com/os/v2/open-source.svg?v=103)](https://GitHub.com/guilhermeborgesbastos/live-resume/stargazers/) [![FOSSA Status](https://app.fossa.com/api/projects/git%2Bgithub.com%2Fguilhermeborgesbastos%2Flive-resume.svg?type=shield)](https://app.fossa.com/projects/git%2Bgithub.com%2Fguilhermeborgesbastos%2Flive-resume?ref=badge_shield) [![Documentation Status](https://readthedocs.org/projects/ansicolortags/badge/?version=latest)](https://github.com/guilhermeborgesbastos/live-resume/wiki) [![GitHub tag](https://img.shields.io/github/tag/guilhermeborgesbastos/live-resume.svg)](https://github.com/guilhermeborgesbastos/live-resume/tags/)

 [![Gitter](https://badges.gitter.im/live-resume/community.svg)](https://gitter.im/live-resume/community?utm_source=badge&utm_medium=badge&utm_campaign=pr-badge) [![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg?style=flat-square)](http://makeapullrequest.com) [![GitHub license](https://img.shields.io/github/license/Naereen/StrapDown.js.svg)](https://opensource.org/licenses/MIT) [![GitHub forks](https://img.shields.io/github/forks/guilhermeborgesbastos/live-resume.svg?style=social&label=Fork&maxAge=259100)](https://GitHub.com/guilhermeborgesbastos/live-resume/network/) [![GitHub stars](https://img.shields.io/github/stars/guilhermeborgesbastos/live-resume.svg?style=social&label=Star&maxAge=259100)](https://GitHub.com/guilhermeborgesbastos/live-resume/stargazers/)

</div>

<h4 align="center">
:anchor: Stand out of the crowd by showing a professional website/resume.
  <br>:necktie: :briefcase: Build fast :rocket: and easy the best Personal Web Application resume!
</h4>

<div align="center">
<br>

[![Watch the video](/markdown/LiveResumeGuilhermeBorgesBastos-v7.1.gif)](https://guilhermeborgesbastos.com/?source=github)

</div>

Get rid of your old and deprecated text resume by using the first **Open-source Web Application** _(100% free)_, which makes a professional personal website and portfolio easy and quick to build.

## What is included❓

* A fully functional _Angular 21_ (LTS) application with a customizable template and content;
* Totally responsive for the mobile and desktop devices _(allow mobile gestures too... ;))_;
* Internationalization for English and Portuguese _(easy for adding/removing new languages - in18 lib)_;
* Mobile navigation sharing _(Share the resume with native apps like Whatsapp, LinkedIn, Facebook, etc...)_;
* A complete [Wiki](https://github.com/guilhermeborgesbastos/live-resume/wiki) that provides support;
* Integrated with Google Analytics;
* Optimized for SEO  _( Crawler and Bots from Google, Bing, etc... )_;
* Using the schemas for structured data (schema.org);
* Firebase integration in the contact form;
* Composed of 5 custom sections ([Welcome](https://guilhermeborgesbastos.com/), [About Me](https://guilhermeborgesbastos.com/about), [Experiences](https://guilhermeborgesbastos.com/experience), [Posts](https://guilhermeborgesbastos.com/posts), and [Contact](https://guilhermeborgesbastos.com/contact));
* Router fragment friendly (e.g: https://guilhermeborgesbastos.com/posts );
* Source code verified by static code analyzers _(safe and ready for production)_;

## Changelog
[Learn about the latest improvements.](https://github.com/guilhermeborgesbastos/live-resume/CHANGELOG.md)

## 🗂 Wiki Documentation & 💬 Community Chat

To get more help on the setup, customization or any other aspect, accessing the following:

* [Wiki on GitHub](https://github.com/guilhermeborgesbastos/live-resume/wiki) - A complete documentation, from _getting started_ until _deploy_.
* [![Gitter](https://badges.gitter.im/live-resume/community.svg)](https://gitter.im/live-resume/community?utm_source=badge&utm_medium=badge&utm_campaign=pr-badge) - A _Community Chat_ for further discussions.

## ⚓Prerequisite

> A video tutorial is also available [watch it](https://youtu.be/SmSCux_qx_Q) _[Video is outdated, use as guideline, if needed]_.

1. Node.js `^20.19.0`, `^22.12.0` or `^24.0.0` (the versions supported by Angular 21). The project pins Node 24 in `.nvmrc`, so with [nvm](https://github.com/nvm-sh/nvm) you can just run `nvm use`. To see what version of Node.js is installed on your machine type the following command in the terminal:
```
node -v
```

2. If you haven't installed Node.js in your machine then go to [this link](https://nodejs.org/en/download/) in order to install node.

3. npm `10` or later (bundled with the Node.js versions above). To check it, run:
```
npm -v
```

4. TypeScript and the Angular CLI are installed locally as project dependencies (TypeScript 5.9, Angular CLI 21); no global installation is required.

## 📥 Installing and Executing locally

> A video tutorial is also available [watch it](https://youtu.be/SmSCux_qx_Q).

1. Fork this repository, by clicking the `Fork` button at the top-right on this page.
[![Learn how to fork GitHub projects](/markdown/fork.png?cache=off)](https://guides.github.com/activities/forking/)

2. Clone the forked repository from your GitHub account.
```
git clone https://github.com/[replace-with-your-github-username]/live-resume.git
```

3. Go to the cloned directory (e.g. `cd live-resume`).

4. Run `npm ci` (or `npm install`). No `--force` or `--legacy-peer-deps` flag is needed.

5. Inner the folder of the cloned project, start the application:
```
npx ng serve -o --host 0.0.0.0 --configuration en
```

**P.S:** `npm run start:en` (or `npm run start:pt`) starts the same dev server without the extra flags. If you prefer a global `ng` command, run `npm install -g @angular/cli@21`.

**Note:** the optional parameters:
* `-o` aliases for opening the default browser as soon the application is served.
* ` --host 0.0.0.0` is useful if you want to see how your application runs on a mobile or from some other laptop/computer/network. 
* ` --configuration=en` in this example the application will be displayed in **en-US**, by replacing the `en`with `pt` => `--configuration pt`, the application language would be **pt-BR**. 

6. After that, the command will start a server instance and listen on port `4200`. Open (http://localhost:4200/) in your browser. The **Live Resume** will be displayed.

> Please, feel free to make improvements, or any sort of changes and send it back via **pull request**. Your contribution is always welcome!

## ✅ Testing and quality checks

| Command | What it does |
| --- | --- |
| `npm run lint` | ESLint (flat config in `eslint.config.js`) with the angular-eslint rules for TypeScript and templates. |
| `npm run validate:posts` | Checks `src/assets/data/posts.json` (see [Validating posts.json](docs/add-post-skill.md#validating-postsjson)). |
| `npm run validate:context` | Checks the AI Assistant's notes in `src/assets/data/assistant-context.txt` (see [Notes for AI answers](docs/ai-assistant-data.md#notes-for-ai-answers-assistant-contexttxt)). |
| `npm --prefix functions ci && npm --prefix functions test` | Installs and tests the Cloud Functions behind the AI answers (`functions/`); the model is stubbed, so no paid calls. |
| `npm test -- --watch=false --browsers=ChromeHeadless` | Unit tests (Jasmine + Karma). |
| `npm run build -- --configuration production` | Production build; must finish without warnings. |
| `npm run build-locale` | Localized builds for both languages (`dist/en`, `dist/pt`). Missing translations fail the build. |
| `npm run test:e2e` | Builds both locales and runs the Playwright browser suite. |
| `npm run test:e2e:run` | Runs the browser suite against the existing `dist/` output (no rebuild). |
| `npm run test:e2e:docker` | Builds the Docker image, runs it on port 8080 and runs the browser suite against the container. |

The browser suite (`e2e/`) runs Chromium at desktop (1440×900) and mobile (Pixel 7) sizes against the production builds, served by `e2e/serve.mjs` at `http://127.0.0.1:4300/en/` and `/pt/` (change the port with `E2E_PORT`). It checks rendering and layout, translations, fragment navigation, the carousels (buttons and swipe), mobile navigation, the 404 page and contact-form validation. Firebase, reCAPTCHA and Google Analytics requests are stubbed or blocked, so tests never send real data, and any console error, page error or failed request fails the run.

Install the browser once with `npx playwright install chromium`. Results go to `test-results/`: an HTML report (`npx playwright show-report test-results/report`), landing-page screenshots for every locale and viewport in `test-results/screenshots/`, and screenshots plus traces of any failing test in `test-results/artifacts/`.

The GitHub Actions workflow (`.github/workflows/ci.yml`) runs all of these checks on every push and pull request.

## 🐳 Running with Docker

The `Dockerfile` builds both languages from the lockfile and serves them with Nginx, at the same `/en/` and `/pt/` paths as production:

```
docker build -t live-resume .
docker run --rm -p 8080:80 live-resume
```

Then open http://localhost:8080/en/ or http://localhost:8080/pt/. `/en` and `/pt` redirect to their trailing-slash form, other paths under a language return that language's app (so its 404 page is shown), and anything outside `/en/` and `/pt/` returns 404. Run `npm run test:e2e:docker` to build the image and run the browser suite against a container.

Published images: [`guilhermeborgesbastos/live-resume`](https://hub.docker.com/r/guilhermeborgesbastos/live-resume) on Docker Hub (`linux/amd64` and `linux/arm64`).

**Publishing a release.** The `Docker publish` workflow (`.github/workflows/docker-publish.yml`) runs when a version tag is pushed. Set the version, merge, then tag the merged commit:

```
npm version 2.1.0 --no-git-tag-version   # updates package.json and package-lock.json; commit it in a PR
git tag v2.1.0 && git push origin v2.1.0
```

The workflow fails unless the tag equals `package.json`'s version. It runs the browser suite against the container, then pushes `2.1.0`, `2.1`, `2`, `latest` and `sha-<commit>`; pre-release tags such as `v2.1.0-rc.1` only publish their exact version. It needs a `DOCKERHUB_TOKEN` repository secret (a Docker Hub access token with read & write access), and optionally a `DOCKERHUB_USERNAME` variable (defaults to the repository owner). Pull requests that change the image run the same build and tests without publishing.

## 🤖 AI Assistant

Visitors can ask questions about the CV from the floating **Ask my AI Assistant** button (shown with a robot icon) or the **AI Assistant** page (`/en/assistant`, `/pt/assistant`). Under the hood it is a rule-based assistant that runs in the browser: answers are assembled only from `src/assets/data/{about,experiences,posts}.json`, cite their source, and anything outside the supported questions gets a fallback pointing to the Contact section. The conversation is kept in memory for the current tab only. To change what it knows (jobs, education, certificates, languages, topics), see [Updating the AI Assistant's data](docs/ai-assistant-data.md).

Optionally, questions the rule-based assistant can't answer can go to **AI answers**: a Firebase Cloud Function (`functions/`) asks Claude Haiku 5.5 on the Claude API to write a short answer from the same JSON files and from notes in `src/assets/data/assistant-context.txt`, checks it against them, and returns it with its sources, labelled as AI-generated. It's behind App Check and daily, monthly and per-visitor limits. The function keeps each question it receives, with its answer, in Firestore for 90 days (nothing that identifies the visitor), so say so in your privacy notice if you turn it on. It stays off until a Firebase project, a reCAPTCHA key and `assistantHosted.enabled` are set in the environment files. Setup, limits and rollback are in [DEPLOYMENT.md](DEPLOYMENT.md#ai-answers-firebase).

## ✍️ Adding posts with Claude Code

The repository includes a [Claude Code](https://claude.com/claude-code) skill that adds a new card to the **Posts** section. Run `/add-post <article URL>` and it writes the English and Portuguese title and description, passes all of that text through the [Humanizer](https://github.com/blader/humanizer) skill, saves the thumbnail and inserts the record into `src/assets/data/posts.json`. Full guide: [docs/add-post-skill.md](docs/add-post-skill.md).

* [Requirements](docs/add-post-skill.md#requirements): Claude Code plus the Humanizer plugin
* [Usage](docs/add-post-skill.md#usage)
* [What the skill does](docs/add-post-skill.md#what-the-skill-does)
* [Writing rules](docs/add-post-skill.md#writing-rules): 275-character limit, allowed HTML, both languages
* [Validating posts.json](docs/add-post-skill.md#validating-postsjson) with `npm run validate:posts`
* [Adding a post by hand](docs/add-post-skill.md#adding-a-post-by-hand)
* [Troubleshooting](docs/add-post-skill.md#troubleshooting)

## 🔨 How to customize?

In the [Wiki Doc.](https://github.com/guilhermeborgesbastos/live-resume/wiki/applying-customizations) there is a specific page supporting you on how to apply customizations to the layout and more... [See page](https://github.com/guilhermeborgesbastos/live-resume/wiki/applying-customizations)

To turn this site into yours:

1. **Personal details:** `personal` in `src/environments/environment.ts` and `environment.prod.ts` (keep both in step). `name` and `firstName` are used for the page titles, the welcome message, the assistant's "Contact …" button and how the AI answers refer to you. `brand` is the header logo, `cvFile` the PDF behind the download button (put yours under `src/assets/`), `siteUrl` your site's address, `pitch` the line used when the page is shared and `sideProjectUrl` an app of yours linked from the header (under More on wide screens) in a new tab (empty hides it; its label and description are `nav@@sideProject` and `nav@@sideProject.title` in the xlf files), and `book` a book of yours featured in its own section between Experience and Posts: per language, the book's site (the cover links to it), the pages for the free reading copy and the audiobook and the cover image under `src/assets/book/` (its texts are the `book@@book.*` entries in the xlf files; `null` hides the section). `seo` holds, per language, the page title, the description and your job title that search engines and link previews show (`null` falls back to "Live Resume - <name>" and the pitch).
2. **Firebase (optional):** the committed `firebaseConfig` and `recaptchaSiteKey` are empty, so the site runs without Firebase: no analytics, the contact form says it can't send, and the assistant answers only in the browser. To enable them, create your own Firebase project and fill in both environment files ([DEPLOYMENT.md](DEPLOYMENT.md) covers App Check and the Firestore rules). To keep your keys out of a public fork, run `git update-index --skip-worktree src/environments/environment.ts src/environments/environment.prod.ts` after filling them in.
3. **Your CV:** `src/assets/data/about.json`, `experiences.json` and `posts.json`, plus the notes in `assistant-context.txt` ([docs/ai-assistant-data.md](docs/ai-assistant-data.md)). The tests run against a frozen copy in `src/testing/cv/`, so changing your data doesn't break them.
4. **Images:** replace the photo and illustrations under `src/assets/template/` (`about/`, `contact/`, `welcome/`) and the company logos referenced from `experiences.json`.
5. **Search and link previews:** nothing to edit by hand. `npm run build-locale` ends with `scripts/seo.mjs`, which writes each language's `<head>` (title, description, canonical address, language links, Open Graph/Twitter tags and schema.org data about you) and `robots.txt` and `sitemap.xml` for the domain root, all from `personal` (`siteUrl`, `seo`) and your CV data. Replace `src/assets/og-image.png` (the picture link previews show, about 1200x630) and `src/assets/favicon/site.webmanifest`. After your first deploy, add the site to Google Search Console and submit `https://<your domain>/sitemap.xml` ([DEPLOYMENT.md](DEPLOYMENT.md), "Search engines").
6. **Hosting:** `deploy.sh` (the S3 bucket and site URL) and, if you deploy the AI answers, `ALLOWED_ORIGINS` in `functions/src/index.ts` and `.firebaserc`.

## 🖋 Contribute

Feel free to add new features, language supports, fix bugs, or improve the docs. Any kind of help is appreciated! If you make any kind of improvements, please, send them back as a **Pull Request**. Let's keep making it better and up-to-date.

## Credits©️

This project uses several open source packages:

- [Angular](https://github.com/angular)
- [Angular CLI](https://cli.angular.io)
- [Font Awesome](https://fontawesome.com)
- [Firebase](https://firebase.google.com)
- [HammerJS](https://hammerjs.github.io)
- [Playwright](https://playwright.dev)

---

> Site [www.guilhermeborgesbastos.com](https://www.guilhermeborgesbastos.com)<br>
> LinkedIn [profile](https://www.linkedin.com/in/guilhermeborgesbastos)<br>
> Facebook [profile](https://www.facebook.com/guilherme.borgesbastos)

## 📝 License

The theme is available as open source under the terms of the [MIT License](https://opensource.org/licenses/MIT).

[![Analytics](https://ga-beacon.appspot.com/UA-168686195-1/live-resume/home-page?pixel)](https://github.com/igrigorik/ga-beacon)

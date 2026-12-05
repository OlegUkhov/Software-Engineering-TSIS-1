# 01 · Requirements baseline

Project: TSIS #01, personal website of Oleg Ukhov (KBTU, Information Systems, 3rd year)
Document owner: Oleg Ukhov · Prepared with AI assistance (see `08-ai-log.md`)
Version: 1.0 (baseline for checkpoint #01) · Date: 2026-12-05
Status: **submitted for checkpoint #01, awaiting teacher approval**

All facts about the student used in this project come from the data block the student filled in on 2026-12-04 (`CLAUDE.md` §3). Nothing outside that block may appear on the site.

---

## 1. Purpose

Build and publish an original personal website through a documented vibe-coding workflow. The site presents the student's education, completed coursework, projects, hobbies, achievements and plans in Kazakh, Russian and English, and is hosted for free on InfinityFree over HTTPS.

The engineering trail (requirements → design → code → tests → review → deployment) is a deliverable in its own right, so every requirement below has a stable ID that later documents refer to.

## 2. Target audience and their goals

| ID | Audience | What they want from the site |
|---|---|---|
| A-1 | Course teacher and assistants | Check every assignment requirement quickly: three languages, required content, privacy, working navigation, HTTPS. |
| A-2 | Classmates and KBTU students | See what the author studies, what he builds, what he listens to; find a way to reach him. |
| A-3 | Future internship / employer reviewers (DevOps, DevSecOps direction) | Understand skills, stack and current projects in under a minute; reach GitHub. |
| A-4 | Kazakh- or Russian-speaking visitors without English | Read the whole site in their language without hitting untranslated text. |

## 3. Scope

**In scope**
- Five static pages: Home, Education, Projects, Activities, Plans & Contact; plus a 404 page.
- Full kk / ru / en localisation of content, navigation, buttons, form messages, alt texts and page metadata.
- Contact block (email + GitHub) with a client-side validated form that opens a mail draft.
- Visual effect layer and synthesized interface sounds (student request, `CLAUDE.md` §6) with mute and reduced-motion support.
- Deployment to an InfinityFree free subdomain over HTTPS.
- Engineering evidence in `docs/`.

**Exclusions (deliberately out of scope)**

| ID | Excluded | Reason |
|---|---|---|
| EX-1 | Authentication / private areas | Optional in the assignment; a cosmetic login scores 0. No private material is published, so nothing needs protection. |
| EX-2 | Paid domain, hosting or platform subscriptions | Forbidden by the assignment. |
| EX-3 | Additional languages (ja, zh, fr, tr, it) | Scope discipline under a 2-day deadline. |
| EX-4 | Server-side code, database, sending mail from the server | Static hosting is enough; the form opens the visitor's own mail client. |
| EX-5 | Analytics, cookies, third-party trackers, embedded widgets | Privacy (NFR-04) and offline-safe loading. |
| EX-6 | Album covers, game screenshots, film posters | Copyright. Works are shown through original code-generated artwork plus links to legitimate pages. |
| EX-7 | Grades, GPA, scholarships, phone, home address, housing details | Privacy rules of the assignment; see `03-ethics.md`. |

## 4. Constraints

| ID | Constraint |
|---|---|
| C-1 | Hosting: InfinityFree free plan, subdomain of the form `<StudentID>.freedev.app`, upload via File Manager or FTP, HTTPS version used. |
| C-2 | Stack: semantic HTML5, one CSS file with custom properties, vanilla JavaScript. No frameworks, no build step, no npm runtime dependencies. |
| C-3 | Languages kk, ru, en are mandatory and must work on desktop and mobile. |
| C-4 | Fonts, icons and scripts are self-hosted; no CDN dependencies for anything the page needs to render. |
| C-5 | Repository on GitHub with meaningful commits; diagram sources committed. |
| C-6 | Deadline 2026-12-06 23:59:59. Five teacher checkpoints. Submission format is strict and final. |
| C-7 | No passwords or private credentials anywhere in the repository or in `04_Demo.txt`. |

## 5. Risks

| ID | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-1 | Deadline: about two days for the whole cycle | High | High | Two short iterations, MoSCoW backlog, Won't-items cut first (`02-backlog.md`). |
| R-2 | Kazakh text sounds machine-translated or wrong | Medium | High | Glossary of terms, student proofreads kk personally, unsure phrases marked for review instead of guessed. |
| R-3 | Heavy effects make mobile pages slow or unreadable | Medium | Medium | Effects are progressive: reduced on small screens, disabled under `prefers-reduced-motion`; performance budget in NFR-06. |
| R-4 | InfinityFree limits (sleeping account, file quotas, injected ads/JS, slow first response) | Medium | Medium | Static files only, small total size, test on the real host (T-12…T-15), record limits in `09-launch.md`. |
| R-5 | Web Audio behaves differently on iOS Safari / Android Chrome | Medium | Low | Audio context created only after a user gesture; sound is optional and fails silently. |
| R-6 | Copyright problem with an image or font | Low | High | Asset register in `03-ethics.md`; only own or OFL/CC0 assets. |
| R-7 | Oversharing personal data | Low | High | Classification table in `03-ethics.md`; grep check for phone / grade patterns before release. |
| R-8 | Generated text contains false or inflated claims | Medium | High | Every claim traced to the student's data block; student confirms the final texts. |

## 6. Functional requirements

| ID | Requirement | Priority |
|---|---|---|
| FR-01 | The site has five pages (Home, Education, Projects, Activities, Plans & Contact) with a shared header and footer. | Must |
| FR-02 | A primary navigation with links to all five pages is present on every page and marks the current page. It works without JavaScript; on narrow screens it collapses into a menu button. | Must |
| FR-03 | A language selector (Қаз / Рус / Eng) is in the header of every page. Selecting a language replaces all visible text, alt texts, ARIA labels, `<title>`, meta description and `<html lang>` without a page reload and without losing the scroll position. | Must |
| FR-04 | The selected language is stored in `localStorage` and restored on every page and reload. Without a stored choice the browser language is used if it is kk/ru/en, otherwise ru. The HTML contains Russian fallback text, so a page is readable with JavaScript disabled. | Must |
| FR-05 | Home shows the student's name, a one-line introduction, the portrait (labelled honestly as an AI-stylised portrait), preview links to the four other sections and an explicit language selector in the first screen. | Must |
| FR-06 | Education shows KBTU, the Information Systems major, 3rd year, enrolment in 2024; a timeline of four school periods in Shymkent (grades 1–3, 4–5, 6–8, 9–11); completed subjects in five named groups with short accurate descriptions; highlighted project experience (solo OOP project, Django + Angular team project). | Must |
| FR-07 | Projects shows six projects (Telegram bot, solo OOP project, Django + Angular web project, Obsidian plugins, Go calendar pet project, Cakewalk music sketches), each with what it does, stack, status (done / in progress) and either a safe public link or an explicit "no public link" note. | Must |
| FR-08 | Activities shows hobbies and extracurricular activities (Obsidian journal, Obsidian plugins, guitar, music, cooking, games, selected anime/manga/series/films, system administration) and an achievements block; games carry status badges (100%, favourite, in progress, played). *Changed in iteration 2: books removed, game statuses added (see `02-backlog.md` §5).* Works such as albums and games are illustrated only with original code-generated artwork and linked to legitimate pages. | Must |
| FR-09 | Plans & Contact shows study plans, career plans and light personal goals, the contact methods (email and GitHub only) and a short privacy statement. | Must |
| FR-10 | The contact form (name, email, message) validates on the client: required fields, email format, message length. Error messages appear next to the field in the current language and are announced to screen readers. A valid form opens a `mailto:` draft to the public address; no data is stored or sent to any server. | Must |
| FR-11 | Interface sounds are synthesized with the Web Audio API (hover, click, language change, page change, menu close). No sound plays before the first user gesture. A mute toggle in the header is persisted in `localStorage`. Default volume is low (about 30%). | Should |
| FR-12 | A visual effect layer (parallax, cursor-following light, card tilt, iridescent gradients, frame entry animations, click ripple; since iteration 2 also a firefly cursor, letters that react to the cursor and three rotating 3D elements) is applied on desktop; phones and other touch-first or narrow screens get a light set (forest, frames, transitions, sound) without the heavy layers (D-15). Under `prefers-reduced-motion: reduce` motion effects are disabled and all text is visible immediately. | Should |
| FR-13 | A request to a non-existent URL on the host returns a custom 404 page with the shared header, language selector and a link back to Home. | Should |

## 7. Non-functional requirements

| ID | Category | Requirement | How it is measured |
|---|---|---|---|
| NFR-01 | Responsive | All pages are usable at 360 px, 768 px and 1440 px widths: no horizontal scrolling, readable line length (content max width about 72ch for text), touch targets at least 44×44 px on mobile. | T-04, T-05, T-06 |
| NFR-02 | Accessibility | Landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page and a logical heading order, alt text on every informative image, visible focus, full keyboard operation including menu, language selector and mute, a skip link, body text contrast at least 4.5:1, `prefers-reduced-motion` respected. Target: WCAG 2.1 AA as the guideline. | T-09, Lighthouse accessibility |
| NFR-03 | Usability | Any section is reachable in at most two clicks from Home; the language can be changed with one click from any page; the first screen of Home tells who the author is without scrolling on desktop. | T-01, T-02, T-16 |
| NFR-04 | Privacy | No phone number, home address, ID numbers, grades, GPA or scholarship data on the site or in the repository. No cookies, analytics or trackers; `localStorage` holds only the language and mute preferences. | grep check, T-09, review of `03-ethics.md` |
| NFR-05 | Security | Site served over HTTPS (HTTP redirected where the host allows). No secrets in the repository. External links use `rel="noopener noreferrer"`. User input is never inserted as HTML (`textContent` only). A restrictive Content-Security-Policy `<meta>` allows only own scripts and styles. | T-07, T-11, T-12, security review |
| NFR-06 | Performance | First load of any page at most 1.5 MB including the portrait (portrait compressed, target ≤ 250 KB); no failed requests in the console; animations run at about 60 fps on a desktop browser, and an idle phone-sized page stays at about 60 fps with the CPU slowed 6× (light mode, D-15); scroll handling is throttled with `requestAnimationFrame`. | T-15, T-19, `tools/perf_measure.mjs`, DevTools performance |
| NFR-07 | Maintainability | One `styles.css` with design tokens as custom properties; three i18n JSON files with identical key sets (checked by a script); no unused code, placeholder text or commented-out blocks in the release; README and AGENTS.md describe commands and conventions. | key-parity check, T-15, review |
| NFR-08 | Compatibility | Current Chrome, Firefox and Edge on desktop; Chrome on Android and Safari on iOS. Without JavaScript the content stays readable in Russian. | T-10 |
| NFR-09 | Localisation quality | UTF-8 everywhere; Kazakh letters (ә ғ қ ң ө ұ ү һ і) render correctly on the deployed site; the three versions are semantically equivalent; the student has proofread all three. | T-03, T-13, student sign-off |

## 8. User stories and acceptance criteria

Format: Given / When / Then. Each AC links to the requirements it verifies; tests are planned against the pool in `CLAUDE.md` §12 and are finalised in `06-traceability.md`.

### US-01 · Switch language anywhere
*As the course teacher, I want to switch to Kazakh from any page, so that I can verify the three-language requirement without hunting for a separate site.*

- **AC-01** Given any page is open in English, when I click «Қаз» in the header, then all visible text, alt texts, the tab title, the meta description and `<html lang>` change to Kazakh without a reload. → FR-03 · T-02, T-03, T-14
- **AC-02** Given I have chosen Kazakh, when I open another page or reload, then the page opens in Kazakh. → FR-04 · T-02

### US-02 · Understand the author fast
*As a first-time visitor, I want to see who the author is on the first screen, so that I can decide in seconds whether to read further.*

- **AC-03** Given Home is opened at 1440 px, when the first screen renders, then the name, a one-line introduction, the language selector and links to the four sections are visible without scrolling; at 360 px the name and introduction are visible without scrolling. → FR-05, NFR-03 · T-04, T-06
- **AC-04** Given the system setting "reduce motion" is on, when any page loads, then parallax, tilt and reveal animations are off and all text is visible immediately. → FR-12, NFR-02 · T-09

### US-03 · Check projects and skills
*As an internship reviewer, I want to see each project's purpose, stack and status, so that I can judge practical skills.*

- **AC-05** Given the Projects page, when I look at any project card, then I see its title, what it does, the stack, its status (done / in progress) and either a public link or a "no public link" note. → FR-07 · T-01, T-03
- **AC-06** Given any external link on the site, when I activate it, then it opens in a new tab with `rel="noopener noreferrer"` and leads to an existing page. → FR-07, NFR-05 · T-07

### US-04 · See education in context
*As a classmate or teacher, I want to see the university, the school path and the subjects grouped by area, so that I understand the author's background.*

- **AC-07** Given the Education page, when it loads, then it shows KBTU, Information Systems, 3rd year, enrolled 2024, and a school timeline with four entries in chronological order. → FR-06 · T-01, T-03
- **AC-08** Given the Education page, when I read the subjects section, then subjects appear in five named groups and no grade, GPA or score appears anywhere on the site. → FR-06, NFR-04 · T-03, grep check

### US-05 · Use the site on a phone
*As a mobile visitor, I want working navigation on a 360 px screen, so that I can browse the site from my phone.*

- **AC-09** Given a 360 px wide screen, when I tap the menu button, then a menu with all five pages and the language selector opens; it closes on selection, on the close button and on Esc; no page scrolls horizontally. → FR-02, NFR-01 · T-04

### US-06 · Contact the author
*As a visitor, I want to send a message through a form with clear errors in my language, so that I can reach the author without guessing what went wrong.*

- **AC-10** Given the form is empty, when I submit it, then every required field shows an error in the current language, focus moves to the first invalid field, and nothing is opened or sent. → FR-10 · T-08
- **AC-11** Given the email field contains `abc@`, when I submit, then an "invalid email" message is shown in the current language. → FR-10 · T-08
- **AC-12** Given all fields are valid, when I submit, then a mail draft to the public address opens with the subject and message filled in, and no data is stored by the site. → FR-10, NFR-04 · T-08, T-11

### US-07 · Control sound
*As a visitor who works in a quiet place, I want sounds to be quiet and easy to turn off, so that the site does not bother me.*

- **AC-13** Given the page has just loaded, when I have not interacted yet, then no sound plays. → FR-11 · T-10
- **AC-14** Given I press the mute button, when I hover and click elements or move to another page, then no sound plays, and the setting survives a reload. → FR-11 · T-02, T-10

### US-08 · Keyboard and screen reader access
*As a keyboard or screen reader user, I want every control reachable and described, so that I can use the site without a mouse.*

- **AC-15** Given any page, when I move through it with Tab only, then a skip link comes first, every interactive element is reachable in a logical order and has a visible focus indicator. → NFR-02 · T-09
- **AC-16** Given any language, when a screen reader reads images and icon buttons, then informative images have alt text in that language and decorative ones are hidden (`alt=""` / `aria-hidden`). → NFR-02, FR-03 · T-09

### US-09 · Trust the site with privacy
*As a visitor (and as the teacher checking ethics), I want a short privacy statement, so that I know what the site publishes and stores.*

- **AC-17** Given the Plans & Contact page, when I read the privacy statement, then it says what is published, what is deliberately not published (grades, phone, address), that there are no cookies or trackers, and that only language and sound preferences are stored in the browser. → FR-09, NFR-04 · T-03
- **AC-18** Given the deployed site, when it is checked page by page and with a text search of the repository, then no phone number, address or grade value is found. → NFR-04 · grep check, T-12

### US-10 · Recover from a wrong URL
*As a visitor who followed a broken link, I want a helpful page, so that I can get back to the site.*

- **AC-19** Given the deployed site, when I open a non-existent URL, then a custom 404 page appears with the header, the language selector and a link to Home. → FR-13 · T-11

### US-11 · Find shared interests
*As a classmate, I want to see what the author listens to, plays and does outside study, so that I can find common ground.*

- **AC-20** Given the Activities page, when it loads, then it shows the hobby blocks listed in FR-08 and a separate achievements block, in the current language. → FR-08 · T-03
- **AC-21** Given an album, game or film card, when I look at its image, then the image is original artwork made for this site (no cover, poster or screenshot) and the card links to a legitimate page about the work. → FR-08 · T-07, copyright review in `03-ethics.md`

## 9. Coverage summary

| Requirement | Covered by AC |
|---|---|
| FR-01 | AC-05, AC-07 (pages exist and are reachable; navigation tested in T-01) |
| FR-02 | AC-09 |
| FR-03 | AC-01, AC-16 |
| FR-04 | AC-02 |
| FR-05 | AC-03 |
| FR-06 | AC-07, AC-08 |
| FR-07 | AC-05, AC-06 |
| FR-08 | AC-20, AC-21 |
| FR-09 | AC-17 |
| FR-10 | AC-10, AC-11, AC-12 |
| FR-11 | AC-13, AC-14 |
| FR-12 | AC-04 |
| FR-13 | AC-19 |
| NFR-01 | AC-09 |
| NFR-02 | AC-04, AC-15, AC-16 |
| NFR-03 | AC-03 |
| NFR-04 | AC-08, AC-12, AC-17, AC-18 |
| NFR-05 | AC-06 |
| NFR-06 | T-15 (budget check) |
| NFR-07 | key-parity script, T-15 |
| NFR-08 | T-10 |
| NFR-09 | AC-01, T-13 |

Totals: 13 functional requirements, 9 non-functional requirements, 11 user stories, 21 acceptance criteria.

## 10. Change log

| Date | Version | Change | Reason |
|---|---|---|---|
| 2026-12-05 | 1.0 | Baseline created | Phase 1 / checkpoint #01 |
| 2026-12-06 | 1.1 | FR-12: light effect set on phones; NFR-06: phone performance target with CPU throttling, measured by `tools/perf_measure.mjs` and T-19 | Student complaint about lag on the phone, BL-53 |

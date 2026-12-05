# 04 · Software design

Version: 1.0 (for checkpoint #02) · Date: 2026-12-05
Inputs: `01-requirements.md` (FR/NFR/AC IDs), `03-ethics.md` (privacy and asset rules), `CLAUDE.md` §5–§7 (stack, visual concept).
Diagram sources: `docs/05-uml/` (Mermaid `.mmd`, PlantUML `.puml`). The Mermaid diagrams are also embedded below so GitHub renders them.

---

## 1. Glossary of key terms (kk / ru / en)

Used by all three dictionaries so the translations do not drift. Kazakh column: **to be proofread by the student** before release (risk BG-2).

| Concept | kk | ru | en |
|---|---|---|---|
| Home | Басты бет | Главная | Home |
| Education | Білім | Образование | Education |
| Projects | Жобалар | Проекты | Projects |
| Activities (hobbies + extracurricular) | Қызығушылықтар | Увлечения | Activities |
| Plans & Contact | Жоспарлар мен байланыс | Планы и контакты | Plans & Contact |
| Major (programme) | Мамандық | Направление | Major |
| Information Systems | Ақпараттық жүйелер | Информационные системы | Information Systems |
| Year of study | курс (3-курс) | курс (3 курс) | year (3rd year) |
| Subject | Пән | Дисциплина | Subject |
| Semester | Семестр | Семестр | Semester |
| School | Мектеп | Школа | School |
| Achievement | Жетістік | Достижение | Achievement |
| In progress / Done | Әзірленуде / Аяқталды | В работе / Готово | In progress / Done |
| Contact | Байланыс | Контакты | Contact |
| Privacy | Құпиялылық | Конфиденциальность | Privacy |
| Language | Тіл | Язык | Language |
| Sound on / off | Дыбысты қосу / өшіру | Включить / выключить звук | Sound on / off |
| Send | Жіберу | Отправить | Send |
| Required field | Міндетті өріс | Обязательное поле | Required field |
| AI-stylised portrait | ЖИ арқылы стильдендірілген портрет | Портрет, стилизованный ИИ | AI-stylised portrait |
| Language selector labels | Қаз · Рус · Eng | Қаз · Рус · Eng | Қаз · Рус · Eng |

Rule: titles of albums, games, films and books stay in their original form (or the commonly used Russian title in ru), never translated word for word.

## 2. Sitemap

Source: [`05-uml/sitemap.mmd`](05-uml/sitemap.mmd)

```mermaid
flowchart TD
    H["index.html<br/>01 Home"]
    E["education.html<br/>02 Education"]
    P["projects.html<br/>03 Projects"]
    A["activities.html<br/>04 Activities"]
    C["plans-contact.html<br/>05 Plans & Contact"]
    N["404.html<br/>Not found"]
    X(["External: GitHub, legitimate pages about works"])
    M(["mailto: draft in the visitor's mail app"])

    H --> E & P & A & C
    E -. "next" .-> P
    P -. "next" .-> A
    A -. "next" .-> C
    N --> H
    P --> X
    A --> X
    C --> X
    C --> M
```

Depth is one level: every page is one click from Home and one click from any other page through the header (NFR-03). Each inner page ends with a "next section" link, so the site can also be read in order like a short story: school → university → what I build → what I love → where I go next.

| Page | Sections (editorial numbering) | Requirements |
|---|---|---|
| `index.html` | Hero (name, one line, portrait, language selector) · 01–04 section previews · short "now" strip (current semester, Go pet project) | FR-05 |
| `education.html` | 01 KBTU · 02 School timeline · 03 Subjects in five groups · 04 Project experience · 05 Languages | FR-06 |
| `projects.html` | 01 In progress (Go calendar) · 02 Done (bot, OOP solo, Django + Angular, Obsidian plugins) · 03 For fun (Cakewalk sketches) | FR-07 |
| `activities.html` | 01 Obsidian journal + plugins · 02 Music (guitar, albums, favourites) · 03 Games · 04 Screen picks · 05 Cooking · 06 System administration · 07 Achievements (iteration 2: books and "next hobbies" removed, the goals live in Plans) | FR-08 |
| `plans-contact.html` | 01 Study plans · 02 Career (serious goal + the joke) · 03 Small personal goals · 04 Contact (links + form) · 05 Privacy statement | FR-09, FR-10 |
| `404.html` | Message, link home, header and language selector | FR-13 |

## 3. Wireframes (low fidelity)

Legend: `[ ]` button/link, `( )` image/art, `···` text, `▒` effect layer. Sizes are indicative.

### 3.1 Home, desktop (1440 px)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ (OU)  Home  Education  Projects  Activities  Plans & Contact   [Қаз|Рус|Eng] [♪]│  ← sticky header, blur on scroll
├──────────────────────────────────────────────────────────────────────────────┤
│ ▒▒ parallax forest layers + fireflies + cursor light ▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒ │
│                                                                              │
│   OLEG UKHOV                                         ┌──────────────┐        │
│   ··· one line: IS student at KBTU, 3rd year,        │  (portrait)  │        │
│   ··· building things in Go, playing guitar          │  glow edge,  │        │
│                                                      │  dark fade   │        │
│   Read in: [Қазақша] [Русский] [English]             └──────────────┘        │
│                                                      AI-stylised portrait    │
├──────────────────────────────────────────────────────────────────────────────┤
│ 01 Education ─────────────┐  02 Projects ──────────────────────────┐         │
│ ··· KBTU, IS, school path │  ··· Go calendar in progress, bot,     │         │
│ [→]                       │  ··· plugins            [→]            │         │
│                           │  (taller card, tilt)                   │         │
│ 03 Activities ─────────────────────────┐  04 Plans & Contact ──────┐        │
│ ··· guitar, ~100 albums, games         │  ··· DevSecOps, contact   │        │
│ [→]  (art strip)                       │  [→]                      │        │
├──────────────────────────────────────────────────────────────────────────────┤
│ Now: Software Engineering · Go · pet project in Go + Docker                   │
├──────────────────────────────────────────────────────────────────────────────┤
│ footer: nav · Privacy · Credits · © 2026 Oleg Ukhov                           │
└──────────────────────────────────────────────────────────────────────────────┘
```
Cards have different widths and heights on purpose (no three identical columns, `CLAUDE.md` §6.5).

### 3.2 Home, mobile (360 px)

```
┌──────────────────────────┐
│ (OU)          [♪] [☰]    │ ← menu button opens overlay
├──────────────────────────┤
│ ▒ soft gradient + drift ▒│ ← no heavy blur/parallax on mobile
│ ( portrait, 60% width )  │
│ OLEG UKHOV               │
│ ··· one line intro       │
│ [Қаз] [Рус] [Eng]        │ ← selector visible in the first screen
├──────────────────────────┤
│ 01 Education         [→] │
│ ··· short                │
├──────────────────────────┤
│ 02 Projects          [→] │
├──────────────────────────┤
│ 03 Activities        [→] │
├──────────────────────────┤
│ 04 Plans & Contact   [→] │
├──────────────────────────┤
│ footer (stacked)         │
└──────────────────────────┘

Menu open:
┌──────────────────────────┐
│ (OU)              [✕]    │
│ ░ dimmed page behind ░░░ │
│  Home                    │
│  Education               │
│  Projects                │
│  Activities              │
│  Plans & Contact         │
│  [Қаз] [Рус] [Eng]       │
│  [♪ Sound off]           │
└──────────────────────────┘
```

### 3.3 Education, desktop

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ header                                                                       │
├──────────────────────────────────────────────────────────────────────────────┤
│ 02 / EDUCATION   (big heading, word-by-word reveal)                          │
│ 01 KBTU ── Information Systems · 3rd year · since 2024                        │
│ 02 School path (vertical timeline, glowing line grows on scroll)             │
│    ● 1–3  School-lyceum No. 40, Shymkent                                      │
│    ● 4–5  School No. 12                                                       │
│    ● 6–8  Private school "Arofat"                                             │
│    ● 9–11 Back to school No. 12                                               │
│ 03 Subjects                                                                  │
│   ┌ Programming basics ───────┐ ┌ Languages & web ──┐ ┌ Infrastructure ─────┐ │
│   │ PP1 · PP2 · ADS · OOP · DB │ │ Go · Web Dev      │ │ ICT · Arch · Net ·  │ │
│   │ ··· one line each         │ │ (Django+Angular)  │ │ Cybersecurity       │ │
│   └───────────────────────────┘ └───────────────────┘ └─────────────────────┘ │
│   ┌ Mathematics ──────────────────────┐ ┌ This semester ───────────────────┐   │
│   │ Statistics · Calc 1–2 · LinAlg ·  │ │ SE · Basics of IS · Business for │   │
│   │ Discrete structures               │ │ IS                               │   │
│   └───────────────────────────────────┘ └──────────────────────────────────┘   │
│ 04 Project experience: OOP solo · Django+Angular team                         │
│ 05 Languages: Русский (native) · Қазақша (A2) · English (B1+)                 │
│                                         [next: 03 Projects →]                │
├──────────────────────────────────────────────────────────────────────────────┤
│ footer                                                                       │
└──────────────────────────────────────────────────────────────────────────────┘
```
Mobile: same order in one column; subject groups become collapsible `<details>` blocks (work without JS); timeline line on the left edge.

### 3.4 Projects and Activities, desktop (card grid)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ 03 / PROJECTS                                                                │
│ ┌──────────── IN PROGRESS (wide card) ─────────────────────────────────────┐ │
│ │ Personal calendar in Go     Go · Docker      status: in progress        │ │
│ │ ··· what it does / why                                                   │ │
│ └──────────────────────────────────────────────────────────────────────────┘ │
│ ┌ Telegram bot ───────┐ ┌ OOP project (solo) ──────────┐ ┌ Django+Angular ┐  │
│ │ ··· local → Railway │ │ ··· done alone, max result   │ │ ··· team       │  │
│ │ no public link      │ │                              │ │                │  │
│ └─────────────────────┘ └──────────────────────────────┘ └────────────────┘  │
│ ┌ Obsidian plugins ─────────────┐ ┌ Cakewalk sketches (for fun) ┐            │
└──────────────────────────────────────────────────────────────────────────────┘

04 / ACTIVITIES — album shelf:
 ( art KSG: smoke/green ) ( art: aeroplane ) ( art: RAM ) ( art: Currents ) …
   title · artist · 10/10          each card = generated artwork + link
```

### 3.5 Plans & Contact, mobile

```
┌──────────────────────────┐
│ 05 / PLANS & CONTACT     │
│ 01 Study ···             │
│ 02 Career ··· (joke, then│
│    the serious goal)     │
│ 03 Small goals: bonsai,  │
│    synthesizer, LinkedIn │
│ 04 Contact               │
│  [✉ email] [GitHub]      │
│  Name     [__________]   │
│  Email    [__________]   │
│  ! error text (aria-live)│
│  Message  [__________]   │
│  [ Send ]                │
│ 05 Privacy ···           │
└──────────────────────────┘
```

## 4. Architecture

A static multi-page site. There is no server code: the host only serves files.

| Layer | Files | Responsibility |
|---|---|---|
| Structure | `index.html`, `education.html`, `projects.html`, `activities.html`, `plans-contact.html`, `404.html` | Semantic markup, landmarks, Russian fallback text, `data-i18n` keys |
| Presentation | `css/styles.css` | Design tokens (custom properties), layout, components, effect styles, reduced-motion overrides |
| Content | `i18n/kk.json`, `i18n/ru.json`, `i18n/en.json` | All localized text, alt texts, metadata, form messages; identical key sets |
| Behaviour | `js/boot.js`, `js/i18n.js`, `js/sound.js`, `js/effects.js`, `js/art.js`, `js/main.js` | See section 5 |
| Assets | `assets/fonts/`, `assets/img/` | Self-hosted OFL fonts with licence files, portrait, favicon |
| Host config | `.htaccess` | `ErrorDocument 404 /404.html`, UTF-8 charset, HTTP → HTTPS redirect if allowed |

### 4.1 Component diagram

Source: [`05-uml/component.puml`](05-uml/component.puml) (PlantUML). Summary of the same structure in Mermaid for GitHub rendering:

```mermaid
flowchart LR
  subgraph Dev["Developer machine"]
    Repo["Git repo (GitHub)"] --> Up["FTP / File Manager upload"]
  end
  subgraph Host["InfinityFree (Apache)"]
    HT[".htaccess"]
    Pages["*.html"]
    CSS["css/styles.css"]
    JSF["js/*.js"]
    Dict["i18n/*.json"]
    Assets["assets/"]
  end
  subgraph Browser["Visitor's browser"]
    DOM["Page DOM"]
    Boot["boot.js"]
    I18n["I18n"]
    Prefs["Prefs"]
    LS[("localStorage<br/>ou.lang, ou.sound")]
    Main["Nav + ContactForm"]
    FX["Effects"]
    Art["Art"]
    Snd["Sound"]
    WA{{"Web Audio API"}}
  end
  Up --> Host
  Pages --> DOM
  CSS --> DOM
  Assets --> DOM
  JSF --> Boot
  Boot --> Prefs
  I18n -- "fetch same-origin" --> Dict
  I18n --> DOM
  I18n --> Prefs --> LS
  Main --> I18n
  Main --> DOM
  FX --> DOM
  Art --> DOM
  Snd --> WA
  Snd --> Prefs
```

### 4.2 JavaScript modules (class diagram)

Source: [`05-uml/class-js-modules.mmd`](05-uml/class-js-modules.mmd)

```mermaid
classDiagram
    direction LR
    class Prefs {
        +get(key, fallback) string
        +set(key, value) void
    }
    class I18n {
        +supported
        +lang
        +init() Promise
        +setLang(code) Promise
        +t(key) string
        -load(code) Promise
        -apply(root) void
        -applyMeta() void
    }
    class Sound {
        +enabled
        +unlock() void
        +play(name) void
        +toggle() void
    }
    class Effects {
        +reducedMotion
        +init() void
        +shimmer() void
    }
    class Art {
        +renderAll(root) void
    }
    class Nav {
        +init() void
        +open() void
        +close() void
    }
    class ContactForm {
        +init(form) void
        +validate() FieldError[]
        +submit(event) void
    }
    class FieldError {
        +field
        +key
    }
    I18n --> Prefs
    Sound --> Prefs
    ContactForm --> I18n
    ContactForm ..> FieldError
    Nav ..> Sound
    Effects ..> Sound
    I18n ..> Effects
```

| Module | File | Responsibility | Requirements |
|---|---|---|---|
| boot | `js/boot.js` (loaded in `<head>`, tiny, synchronous) | Reads `ou.lang`; if it is not `ru`, adds `i18n-pending` to `<html>` so the Russian fallback does not flash before the stored language is applied (fail-safe timeout 1.5 s); sets `reduced-motion` / `no-js` → `js` classes | FR-04, NFR-02 |
| Prefs | `js/i18n.js` (shared helper) | `localStorage` wrapper with `try/catch` (private mode, disabled storage), key prefix `ou.` | FR-04, FR-11 |
| I18n | `js/i18n.js` | Detect initial language (`?lang=` → stored → browser → `ru`), fetch and cache dictionaries, apply text/attributes/meta, update selector state, fire `langchange` | FR-03, FR-04 |
| Sound | `js/sound.js` | Web Audio synth: create `AudioContext` on first gesture, five named sounds, mute toggle | FR-11 |
| Effects | `js/effects.js` | Parallax, cursor light, tilt, reveal, ripple, shimmer; one `requestAnimationFrame` loop; off under reduced motion | FR-12, NFR-06 |
| Art | `js/art.js` | Draws original SVG artwork for album/game/film cards from `data-art` parameters (palette, motif) | FR-08, AC-21 |
| Nav, ContactForm | `js/main.js` | Mobile menu (Esc, focus return, `aria-expanded`), form validation and `mailto:` | FR-02, FR-10 |

Scripts are classic `defer` scripts sharing one namespace (`window.OU`), loaded in order `i18n → sound → effects → art → main`. No inline scripts, which lets the Content-Security-Policy forbid them. The only exception is `'inline-speculation-rules'`: it allows inline *speculation rules* (a JSON list of pages for the browser to render ahead, added by `main.js`, D-13) and never executable code.

### 4.3 Sequence: language switch

Source: [`05-uml/sequence-language-switch.mmd`](05-uml/sequence-language-switch.mmd)

```mermaid
sequenceDiagram
    autonumber
    actor V as Visitor
    participant LS as Language selector
    participant I as I18n
    participant Pr as Prefs
    participant Srv as Host
    participant D as DOM

    V->>LS: click "Қаз"
    LS->>I: setLang("kk")
    alt not cached
        I->>Srv: fetch /i18n/kk.json
        Srv-->>I: 200 JSON
    else cached
        I->>I: use cache
    end
    I->>D: text, attributes, title, meta, html lang
    I->>Pr: set("lang","kk")
    I-)D: dispatch "langchange"
    opt fetch fails
        Srv--xI: error
        I->>D: keep language, short notice
    end
```

A second sequence diagram covers the contact form: [`05-uml/sequence-contact-form.mmd`](05-uml/sequence-contact-form.mmd). The use-case diagram is in [`05-uml/use-case.puml`](05-uml/use-case.puml).

## 5. Language switching mechanism

1. **Markup.** Text nodes carry `data-i18n="key"`; attributes carry `data-i18n-attr="alt:key; aria-label:key2"`. `<title>` has `data-i18n`, `<meta name="description">` uses `data-i18n-attr="content:…"`. The HTML ships with Russian text inside these elements, so the page is complete without JavaScript (FR-04, NFR-08).
2. **Keys.** Dot notation by page and section: `nav.home`, `meta.education.title`, `edu.timeline.school40`, `form.error.email`. The three JSON files must have identical key sets; a small script compares them (NFR-07).
3. **Initial language.** `?lang=kk|ru|en` in the URL (useful for testing and sharing a link) → stored `ou.lang` → `navigator.languages` match → `ru`.
4. **Applying.** Text is set only with `textContent`, never `innerHTML` (decision D-6). Where a sentence needs a link or emphasis inside, the HTML keeps the element and each part has its own key.
5. **After switching.** `<html lang>` is set (screen readers and hyphenation depend on it), the selector buttons get `aria-pressed`, the scroll position is untouched because nothing reloads, and a `langchange` event lets the form, sound and effects react.
6. **Failure.** If a dictionary cannot be loaded, the current language stays, a one-line notice appears, and nothing throws (T-11).
7. **Local testing.** `fetch()` does not work from `file://`, so the site is opened through `python -m http.server 8000`. Opened as a file, it still shows the Russian fallback.

## 6. Data storage

| Data | Where | Why |
|---|---|---|
| Page structure | HTML files | Static host, readable without JS |
| All localized text | `i18n/*.json` | One source per language; content separated from presentation |
| Artwork parameters | `data-art` attributes in HTML | Small, no extra requests |
| Preferences | `localStorage` keys `ou.lang`, `ou.sound` | Survive reloads; no cookies; nothing leaves the device |
| Contact messages | Not stored | `mailto:` hands the draft to the visitor's mail app |

## 7. Visual design

### 7.1 Tokens (initial values; tuned in phase 3 and checked for contrast)

| Token | Value | Use |
|---|---|---|
| `--c-bg` | `#07090c` | Near-black base with a green-indigo undertone |
| `--c-bg-2` | `#0d1418` | Raised surfaces |
| `--c-ink` | `#e7efe9` | Body text (contrast with `--c-bg` well above 4.5:1) |
| `--c-ink-muted` | `#9db0a8` | Secondary text; must stay ≥ 4.5:1 on `--c-bg-2` |
| `--c-glow` | `#b8ff5a` | Single glowing accent (Ori-like light) |
| `--c-gold` | `#ffcf6b` | Warm highlight, used sparingly |
| `--c-iris-1…3` | `#5be0c8`, `#7a6cff`, `#ff6fd8` | Narrow iridescent range for KSG-style shimmer, never for text |
| Type scale | `clamp()` fluid sizes, ratio ≈ 1.25 on mobile, 1.333 on desktop | Strong contrast between headings and body |
| Spacing | 4 px base: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 72 · 112 | Generous whitespace |
| Breakpoints | mobile-first, 768 px, 1200 px | NFR-01 |

### 7.2 Fonts

Two families, both SIL OFL, self-hosted, must contain the Kazakh letters ә ғ қ ң ө ұ ү һ і:
- Display (headings): **Tektur** (a squared "game HUD" face with a distinctive Cyrillic; variable weight). Until 2026-12-05 this was **Cormorant Garamond**; the student asked for a more interesting Cyrillic, see D-11.
- Text: **Onest** (neutral sans, made with Cyrillic in mind). Fallback choice: **IBM Plex Sans**.

Phase 3 result (2026-12-05): both families were checked with `fontTools` against ә ғ қ ң ө ұ ү һ і (and capitals). No glyph is missing, so the fallback choices were not needed. Each family ships as three variable woff2 subsets (latin, cyrillic, cyrillic-ext) with `unicode-range`, about 140 KB in total; a page downloads only the subsets its language needs.

### 7.3 Effects per page (budget: max two heavy effects on screen)

| Page | Heavy effect(s) | Light effects |
|---|---|---|
| Home | parallax forest + fireflies (canvas) | cursor light, glitch accent on the name only, card tilt |
| Education | glowing timeline line grows on scroll | reveal by words, card tilt on subject groups |
| Projects | smoke filter (`feTurbulence`) behind the "in progress" card | tilt, iridescent border on hover |
| Activities | generated album/game artwork with shimmer | tilt, ripple |
| Plans & Contact | none heavy (form must stay calm) | reveal, focus glow on fields |
| All | — | blurred header on scroll, click ripple, dimmed overlay for the menu, palette shimmer on language change |

Under `prefers-reduced-motion: reduce`: no parallax, tilt, reveal, glitch, smoke animation or fireflies; colour, light hover states and focus styles stay. On narrow screens: no full-screen `backdrop-filter`, canvas particles halved, parallax replaced by a static layered gradient.

### 7.4 Sound map (Web Audio, synthesized)

| Event | Sound | Recipe (initial) |
|---|---|---|
| Hover on card/link | tick | sine 1800 Hz, 40 ms, fast decay, very low gain |
| Click / button | blip | triangle 660 → 990 Hz glide, 80 ms |
| Language change | whoosh | filtered noise, band-pass sweep 400 → 2400 Hz, 300 ms |
| Page navigation | swish | short noise burst, high-pass, 150 ms |
| Menu close | pop | sine 220 Hz, 60 ms, pitch drop |

Global gain 0.3, no sound before the first gesture, mute persisted (FR-11). `prefers-reduced-data` or a missing `AudioContext` switch sound off silently.

### 7.5 Anti-template rules followed

No purple-blue gradient hero, no three equal feature cards, no emoji icons, no stock photos, not a single default font, no marketing tone (`CLAUDE.md` §6.5). The reference sites (mihaileric.com, lexfridman.com, karpathy.ai) gave principles only: a compact identity statement, short navigation with grouped topics, chronological storytelling and plain project links. Their layout and wording are not reused.

## 8. Hosting notes that shape the design

- InfinityFree serves static files through Apache, so `.htaccess` provides the custom 404 page and the UTF-8 charset.
- The free plan uses a browser check (a JavaScript challenge page) against bots. Real browsers pass it; command-line link checkers may receive the challenge page instead of the site. Automated link checks therefore run locally, and the deployed site is tested in real browsers (T-12). To be confirmed and recorded in `09-launch.md`.
- Total size is kept small (NFR-06) because the free plan is slow on the first request.

## 9. Design decisions and trade-offs

| ID | Decision | Alternative considered | Benefit | Cost | Requirements |
|---|---|---|---|---|---|
| D-1 | i18n with JSON dictionaries and one HTML file per page | Separate `/kk/`, `/ru/`, `/en/` folders with copied HTML | One source of content per language; switching keeps the scroll position; translations cannot get out of sync structurally | Needs JavaScript; metadata is updated at runtime, so search engines index the Russian fallback first | FR-03, FR-04, NFR-07 |
| D-2 | Vanilla CSS with custom properties | Bootstrap / Tailwind | Full control over an unusual visual concept; no unused framework code to remove later | More manual layout and component work | NFR-06, NFR-07 |
| D-3 | Multi-page site (5 pages + 404) with repeated header markup | Single page with anchors | Real navigation to test, meaningful `<title>` per page, works without JS | Header and footer markup repeated in six files; any change must be made six times (mitigated by a check script in phase 4) | FR-01, FR-02, NFR-03 |
| D-4 | Authentication left out of scope | Real login with access control | No cosmetic login (worth 0 points), smaller attack surface | No private areas, so every published item must be classified public | EX-1, NFR-04 |
| D-5 | Six small classic scripts in one namespace instead of one `main.js` | Single `main.js`; ES modules | Each file has one job and can be explained separately at the defence; classic `defer` scripts work on any host without MIME issues | A few more requests (small files, cached) | NFR-07 |
| D-6 | Dictionaries contain plain text only, applied with `textContent` | HTML inside translations applied with `innerHTML` | No HTML injection path, CSP can stay strict, translators cannot break markup | Sentences with inline links need several keys | NFR-05 |
| D-7 | Works shown with original code-generated artwork | Official covers and posters | No copyright risk, consistent visual style, near-zero weight | Visitors do not see the real cover; each card links to a legitimate page instead | FR-08, CR-1 |
| D-8 | Every section is a full-screen frame; navigation by buttons, keys, edge zones, drag and swipe (iteration 2) | Long scrolling pages (iterations 0–1) | Feels like a game, one thought per screen, a clear 05/20 position; texts had to become shorter | Content must fit a frame: frames scale down to 84 % at most, below that the frame scrolls by itself (large text zoom, WCAG 1.4.4) instead of hiding anything; without JS the frames are plain stacked sections | FR-01, FR-02, NFR-01, NFR-02 |
| D-9 | Frames inside the existing five pages (global route of 20 frames, the last frame leads to the next page) | One single-page app with all frames | Keeps D-3: real URLs, a `<title>` per page, no-JS fallback, `#frame-id` links | Crossing a page boundary is a page load, softened by an exit slide and an entry slide | FR-01, D-3 |
| D-10 | Background layers are pictures drawn once (SVG data URL as a repeating background) and moved with transforms only | Live inline SVG with CSS filters; canvas redrawn each frame | The browser rasterises each layer once; moving it is cheap compositing. Measured: composited area 38 → 20 megapixels per screen | Changing the forest needs a rebuild of the picture (only on load and resize) | NFR-06, FR-12 |
| D-11 | Glass cards and living text driven by one clock: effects.js writes a phase `--t` on the active frame ten times a second; CSS derives the heading colour wave (`sin`/`cos` per letter) and the text shine (gradient clipped to the glyphs) from it | CSS `@keyframes` on every letter and every line | Measured: style invalidations per 3 s on the subjects frame went from about 5 800 (letters) + 6 500 (lines) back to the level before the effect; restyling happens 10 times a second and only in one frame | A JS timer; the shine moves in small steps (80 per cycle); text tints are pastel so contrast stays ≥ 4.5:1 | FR-12, NFR-02, NFR-06 |
| D-12 | Bubble film follows the pointer: effects.js writes `--fx/--fy/--hx/--hy` on each visible film (the one under the pointer every frame, the others 15 times a second, unchanged values skipped); no CSS transitions on these values; touch screens drift on the D-11 clock | Values on a common parent (restyles the whole frame); transitions on the registered values for smoothness; an animated rotating layer (first version) | Measured on the albums frame, style work per 3 s: with transitions 1 030–1 130 ms (before the film: about 520); without transitions and throttled 645–677 ms; 56–60 fps in all variants. The animated first version fell to 54–56 fps | The films away from the pointer move in 15 steps a second (slow colours, the steps do not show) | FR-12, NFR-02 |
| D-13 | Fast page switch while keeping separate pages: the neighbouring page is rendered ahead with Speculation Rules (only from the first or last frame, menu links on hover; prefetch in other browsers), cross-document View Transitions slide the content while the header, HUD, footer and forest stay; the leave pause is 90 ms instead of 170/260 ms. CSP gains `'inline-speculation-rules'` (JSON only, no executable code) | Rewrite the site as a single-page app (all 20 frames in one document, scripts re-initialised on content swap) | Same visible result for Chromium visitors (the next page opens already built) without rewriting the start-up of ten scripts a day before the deadline; D-3 stays (every page keeps its URL, title and works without JS); measured: click to new URL 91 ms instead of 173–274 ms, no dark gap | Prerendering only in Chromium browsers (not verifiable in headless Chrome, checked by the student in a normal browser); Firefox gets a plain load after a prefetch; one more CSP keyword | NFR-04, NFR-07, FR-12 |
| D-14 | One route in one document: about a second after a page has loaded, `frames.js` fetches the other four pages and adds their frames (set up while hidden: pictures, cards, letters, form, current language) to the same deck. A step into another chapter is then an ordinary frame change; the address (`history.pushState`), tab title, description, menu, HUD and Back button follow the chapter. Hidden frames use `content-visibility: hidden` and are measured just before they come in | Keep only D-13 (prerendered pages + view transitions) | Instant everywhere and in every browser: no page load, no waiting for the browser to prerender (Chromium decides itself when it does, and may drop it); D-3 still holds, because the server keeps five separate pages with their own URLs and the site works without JS; if a page cannot be fetched, the chapters stay separate pages (D-13 is the fallback) | All five pages' markup lives in one document after the merge (about 20 frames; hidden ones are not rendered); one 50 ms task for the merge a second after load; setup code had to accept added content (ui.js, cursor.js, main.js, i18n.js take a scope) | NFR-02, NFR-04, FR-01, FR-02 |
| D-15 | **Light mode** for phones and touch-first or narrow screens (`(pointer: coarse)` or under 768 px, decided once in `boot.js`, class `html.lite`): no bubble film, no living text, no turning rims, no particles, no pages rendered ahead (D-13), no merged deck (D-14), still clouds. On desktop: the film only on the picture under the pointer, living text only in headings, no colour transitions on the letters, turning rims paused outside the frame on screen. Replaces parts of D-11, D-12, D-13 and D-14 | One effect set for every device, tuned down for all | Measured with a real GPU and the CPU slowed 4× and 6× (`tools/perf_measure.mjs`, numbers in `07-test-report.md` §6): the phone scenarios do far less style work, the desktop album frame goes from about 10 to about 35 fps at 4×. Phones keep the forest, frames, transitions and sound, so the site still looks like itself | Phones see a calmer site than desktops; on phones each chapter is a separate page load again (D-13 without prerender); a tablet with a mouse counts as a phone (pointer: coarse is decided by the primary pointer) | NFR-06, FR-12, NFR-01 |

## 10. Reused components and licences

| Component | Origin | Licence | Notes |
|---|---|---|---|
| Tektur | Google Fonts repository | SIL OFL 1.1 | Self-hosted, licence file shipped (replaced Cormorant Garamond on 2026-12-05) |
| Onest | Google Fonts repository | SIL OFL 1.1 | Self-hosted, licence file shipped |
| Portrait | Generated by the student with Google Gemini from own photo | Google generative AI terms | See `03-ethics.md` A-01 |
| Everything else (HTML, CSS, JS, SVG icons, artwork, sounds) | Written for this project | MIT | No third-party libraries or icon packs |

Development tools (not shipped with the site): Mermaid CLI and PlantUML for diagrams, `html-validate` for markup checks.

### 10.1 Implementation notes (phase 3)

- **Invariant titles.** Album, game and film titles that stay in English in every language are marked `<cite lang="en" translate="no">`, so screen readers switch pronunciation and browser translators leave them alone.
- **Touch light.** On devices without hover (`.fx-touch`) the cursor light becomes a slow CSS drift instead of following a pointer.
- **Hero stacking.** The hero uses `isolation: isolate` so the forest and fireflies (z-index −1) stay above the page background.
- **Project grid.** "Done" projects use an uneven 3/5 + 2/5 grid that alternates by row, instead of three equal columns (§7.5, anti-template rule 3).
- **Content Security Policy** (meta tag on every page): `default-src 'self'`; no inline scripts or styles. JS writes only CSS custom properties via `style.setProperty`, and art SVG uses presentation attributes.
- **Development scripts** in `tools/`: `check_i18n.py` (key parity, unused/undefined keys, placeholders, fallback sync, identical header/footer) and `sync_fallback.py` (copies Russian text into the HTML fallback).
- **Server config:** `.htaccess` sets UTF-8, the 404 page, no directory listings, HTTPS redirect and basic security headers.

## 11. Change log

| Date | Version | Change | Reason |
|---|---|---|---|
| 2026-12-05 | 1.0 | First design for checkpoint #02 | Phase 2 |
| 2026-12-05 | 1.1 | Fonts confirmed (no fallback), implementation notes §10.1 | Phase 3 |
| 2026-12-05 | 1.2 | Frame navigation (D-8, D-9), firefly cursor, letter reactions, looping clouds without joins, rim-lit forest, books removed | Student redesign request, see `02-backlog.md` §5 |
| 2026-12-05 | 1.3 | Brighter blue/cyan palette; performance pass: forest layers drawn once into cached pictures, no blend modes or live blur, layers only for moving frames and tilted cards (D-10) | Student feedback: "slow, too gloomy" |
| 2026-12-05 | 1.4 | Display font Tektur for all three languages; glass cards with an iridescent rim (blue, violet, a little pink) that grow on hover; achievement medals as glass lenses; living text (D-11); long headings shrink to their column (frames.js `fitWidths`); Home chapter cards: title across the card, four columns from 1100 px | Student request: "glass, iridescent blue glow, more interesting Cyrillic, coins do not fit" |
| 2026-12-05 | 1.5 | Soap-bubble film on all pictures, the opened picture sways (D-12) | Student request: "the pictures in these cards should sway; add a cyclic soap-bubble iridescence to all images" |
| 2026-12-05 | 1.6 | Bubble film tints the picture itself and reacts to hover; hover on the opened picture; rainbow rim on the Wikipedia link in the opened card | Student: "barely visible, no rainbow on the image itself; add a hover reaction" |
| 2026-12-05 | 1.7 | Even bubble film that follows the pointer instead of drifting ring stripes; iridescent light spot on glass cards; the opened card tilts to the pointer (D-12 rewritten) | Student: "stripes too visible; an even, dense film that reacts to the cursor; less loud; opened cards should tilt" |
| 2026-12-05 | 1.8 | Coin removed from Home; rainbow trail and rainbow halo light behind the cursor; film follows the tilt of the hovered card, saturated on hover; picture tilt in the opened card. Measured on the albums frame: 59–60 fps, style work about 790 ms per 3 s (before any film about 520 ms; the trail costs about 70 ms of it) | Student: "remove the coin; a flying rainbow behind the cursor that lights the background; colour should lean to different hues across the picture and depend on the tilt; saturated on hover; tilt the picture, not the whole block" |
| 2026-12-05 | 1.9 | Rainbow trail and rainbow halo light removed, plain cursor light restored | Student: "remove the cursor glow, the fps drops" |
| 2026-12-05 | 1.10 | Wider spruces in the background; the near forest layer blurred (baked into its SVG picture, not a CSS filter on the moving layer) | Student: "the spruces are drawn very narrow; blur the nearest parallax layer" |
| 2026-12-05 | 1.11 | Portrait caption removed (alt text keeps the AI label); record on the music slide tilts, slide aligned; the bubble film flows after the pointer (springs); D-13 fast page switch; the call-to-action button restyled as glass with a rainbow rim and centred in the form; GitHub address fits one line at 360 px | Student: "remove the portrait caption", "make the record interactive and align the slide", "switching between slides is slow", "the glow should flow when the cursor moves", "the prepare-letter button is out of style and not centred" |
| 2026-12-05 | 1.12 | D-14: all chapters in one document after load; chapter changes without page loads; lazy frame fitting and `content-visibility` for hidden frames | Student: "it does not open instantly everywhere, sometimes I have to wait long, and wait for the animation to start" |
| 2026-12-05 | 1.13 | Pin light of flip cards fixed; Apple compatibility pass: safe areas, iOS audio unlock, content-visibility fallback, hover zoom only with a real hover | Student: "the pin circles sit crooked", "not sure the site works well on Apple devices" |
| 2026-12-06 | 1.14 | D-15 light mode for phones; desktop film only under the pointer; living text in headings only, without letter transitions; rims paused off-screen | Student: "it lags on my phone; the old 12–32 fps were headless numbers without a GPU, measure properly" (`02-backlog.md` BL-53) |

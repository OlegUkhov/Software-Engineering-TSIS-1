# 03 · Content, privacy and ethics

Version: 1.0 · Date: 2026-12-05
Source of all personal facts: the data block filled in by the student on 2026-12-04 (`CLAUDE.md` §3). The student decides what is comfortable to publish; this document records those decisions.

## 1. Publication rules applied

1. Only true information, and only what the student is comfortable publishing.
2. Never published: identity documents and ID numbers (including IIN), home address, phone number, grades, documents.
3. Every personal detail is classified as **public**, **private** (known to the project, not published) or **omitted** (not collected or deliberately left out).
4. Photos or information about other people only with their permission; without it the item is omitted.
5. The site has no authentication (decision EX-1), so nothing private can be "protected": private items are simply not published.
6. Contact method: email and professional links only. Never phone or address.

## 2. Personal data classification

| # | Item | Class | Where / how it appears | Reason |
|---|---|---|---|---|
| P-01 | Full name (Oleg Ukhov / Олег Ухов) | public | Header, Home, metadata | Needed to identify the author. |
| P-02 | University KBTU, major Information Systems, 3rd year, enrolled 2024 | public | Education | Required content. |
| P-03 | School path in Shymkent: grades 1–3 school-lyceum No. 40; grades 4–5 secondary school No. 12; grades 6–8 private school "Arofat"; grades 9–11 back to school No. 12 | public | Education timeline | Required content ("previous school"). Only school names and city, no addresses. |
| P-04 | Completed and current subjects (grouped) | public | Education | Required content. |
| P-05 | GPA, scores, scholarship status | **omitted** | Not on the site; exact values also removed from the repository instruction file | Grades are forbidden by the assignment. The site only says the author studies well and aims for an honours diploma. |
| P-06 | Goal of an honours ("red") diploma | public (as a goal) | Plans | A plan, not a grade; no numbers attached. |
| P-07 | Languages: Russian native, Kazakh A2, English B1+ | public | Education or Home | Relevant for a trilingual site; self-assessed levels, stated as such. |
| P-08 | Note that the student was the best in the Kazakh course group | **omitted** | — | A ranking based on assessment results; close to a grade. Site only says the Kazakh base is "alive". |
| P-09 | Housing details | **omitted** | — | Location-related personal data. |
| P-10 | Full personal plan tracker from Obsidian | **private** | Only selected items in Plans | Personal notes; a curated subset is enough. |
| P-11 | Selected plans: DevSecOps focus, next-semester courses, finishing the pet project, master's degree, DevOps/DevSecOps career, bonsai, synthesizer, LinkedIn | public | Plans | Student selected them for publication. |
| P-12 | Joke "big tech, 300k per nanosecond" | public | Plans, marked clearly as a joke | Student's own humour; the serious goal is stated next to it, so it is not a false claim about salary. |
| P-13 | Hobbies: Obsidian journal, plugins, guitar (since grade 2; music school, left in the 4th year), guitar and headphone models, Cakewalk, music tastes, cooking, games, selected anime/manga/series/films, sysadmin courses, bonsai and synthesizer goals | public | Activities | Student provided them for publication. |
| P-14 | Contents of the personal journal (well-being, daily summaries) | **omitted** | Only the fact that the journal exists and what kinds of notes it holds | Health and mood notes are sensitive. |
| P-15 | Statement that the student has read little | **omitted** | — | Student's wish: only the positive fact (what was read) is published. |
| P-16 | Achievements: first places at school olympiads; self-paced sysadmin courses (Red Hat material, summer 2026); solo OOP project submitted with the maximum result; about 100 albums logged since summer 2026 | public | Activities / Projects | Achievements, not grades. The OOP result is phrased without a number. |
| P-17 | Email `oleguh123@gmail.com` | public | Plans & Contact, form target | Chosen contact method. |
| P-18 | GitHub profile `github.com/OlegUkhov` | public | Plans & Contact, Projects | Professional link. |
| P-19 | Phone number, home address | **omitted** | — | Forbidden by the assignment. |
| P-20 | Portrait (AI-stylised, see A-01) | public | Home | Only the student is in the image; see section 4. |
| P-21 | Identity documents, IIN, student ID number | **omitted** | — | Forbidden. Note: the hosting subdomain format uses a student ID; see risk OS-3. |
| P-22 | Names of friends who played with the Telegram bot, teammates of the Django + Angular project | **omitted** | Projects mention "friends" and "a team" without names | No permission collected from other people. |

## 3. Content inventory (all three languages)

Status values: `planned` (phase 1), `drafted` (phase 3, 2026-12-05: text written in `i18n/*.json`), `proofread by student` (after the student's own reading; required for kk before launch). Source "SD" = student data block of 2026-12-04.

| Page | Content item | Source | Owner | Licence | Permission | kk | ru | en |
|---|---|---|---|---|---|---|---|---|
| All | Navigation labels, buttons, language names, mute label, footer | written for the site | student | MIT (code) / all rights reserved (text) | n/a | drafted | drafted | drafted |
| All | Page `<title>` and meta description ×5 (+404) | written for the site | student | as above | n/a | drafted | drafted | drafted |
| All | Alt texts and ARIA labels | written for the site | student | as above | n/a | drafted | drafted | drafted |
| Home | Name, one-line intro, section previews | SD 3.1 | student | as above | student | drafted | drafted | drafted |
| Home | Portrait (A-01); its alt text says "portrait stylised by AI from my photo" (the visible caption was removed on 2026-12-05 at the student's request) | student | student | see A-01 | student | drafted | drafted | drafted |
| Education | KBTU, major, year, enrolment | SD 3.1 | student | text | student | drafted | drafted | drafted |
| Education | School timeline (4 periods, Shymkent) | SD 3.1 | student | text | student | drafted | drafted | drafted |
| Education | Subject groups and short descriptions | SD 3.2 | student | text | student | drafted | drafted | drafted |
| Education | Language levels | SD 3.1 | student | text | student | drafted | drafted | drafted |
| Projects | Six project cards (purpose, stack, status, link or "no public link") | SD 3.5 | student | text | student; teammates not named | drafted | drafted | drafted |
| Activities | Hobby blocks (journal, plugins, guitar, music, cooking, games, screen picks, sysadmin, new goals) | SD 3.4 | student | text | student | drafted | drafted | drafted |
| Activities | Achievements block | SD 3.7 | student | text | student | drafted | drafted | drafted |
| Activities | Generated artwork for works (albums, games, films) | made by code for this site | student | MIT | n/a | — (images) | — | — |
| Activities | Titles of albums, bands, games, series, films | public titles | rights holders of the works | nominative mention only | not needed for naming a title | kept in original title | kept / official RU title where common | original title |
| Plans & Contact | Study, career and personal plans | SD 3.6 | student | text | student | drafted | drafted | drafted |
| Plans & Contact | Contact methods and form texts, validation messages | SD 3.1 + written for the site | student | text | student | drafted | drafted | drafted |
| Plans & Contact | Privacy statement (draft in §8) | this document | student | text | student | drafted | drafted | drafted |
| 404 | Error message and link home | written for the site | student | text | n/a | drafted | drafted | drafted |

## 4. Asset and copyright register

| ID | Asset | Source | Owner | Licence / terms | Permission / note |
|---|---|---|---|---|---|
| A-01 | Portrait `assets/img/avatar.jpg` (file delivered as `photo_2026-12-05_10-32-07.jpg`) | Generated by the student with **Google Gemini** (tool named by the student on 2026-12-05) from the student's own photo. | student | Google's terms for generative AI features apply; Google states it does not claim ownership of content users generate. The student re-reads the current terms before launch. Gemini images may carry an invisible SynthID watermark, which fits the honest "AI-stylised" label. | Only the student's own face. Checked by viewing the image: no other people (the kitten is a drawn creature), no documents, addresses, numbers or other personal data in the frame. Published with an honest label "AI-stylised portrait" so it is not presented as a photograph. |
| A-02 | Fonts: Tektur (display, since 2026-12-05; replaced Cormorant Garamond), Onest (text). Both passed the Kazakh glyph check (`04-design.md` §7.2) | Google Fonts repository | The Tektur Project Authors; Onest Project Authors | SIL Open Font License 1.1 | Self-hosted as six woff2 subsets in `assets/fonts/`; licence texts `OFL-Tektur.txt`, `OFL-Onest.txt` shipped next to the files and named in `LICENSE`. |
| A-03 | Icons | Hand-drawn inline SVG made for this site | student | MIT (with the code) | No icon packs used. |
| A-04 | Backgrounds, forest parallax layers, smoke texture, card artwork | Generated by SVG / canvas / CSS code in this repository | student | MIT | No stock images. |
| A-05 | Interface sounds | Synthesized at runtime with the Web Audio API | student | MIT (code) | No audio files exist, so there is nothing to license. |
| A-06 | Code (HTML, CSS, JS, scripts) | Written for this project with AI assistance, reviewed by the student | student | MIT | AI assistance logged in `08-ai-log.md`. |
| A-07 | Favicon | SVG monogram "OU" made for the site | student | MIT | — |
| A-08 | 60 pixel pictures of albums, games, series and films (`js/covers.js`) | Drawn from scratch as 32×32 code recipes (rectangles, discs, polygons, lines, dithered light). Composition and colours are a fan interpretation of each work, made while looking at the public Wikipedia article. | student (the pictures); the original covers and posters belong to their labels, studios and publishers | MIT for the code; the works themselves stay with their owners | No cover, poster or screenshot is downscaled, traced, embedded or stored in the repository; reference thumbnails were viewed in a temporary folder outside the repo and deleted with it. Each picture opens a card with a link to the work's Wikipedia article (60 links; the first 58 checked through the Wikipedia API on 2026-12-05, the three new game articles Peak, Ball x Pit and The Forest returned HTTP 200 on 2026-12-05; the book picture was removed with the books block). Non-commercial personal site. |

Rules that keep the register short:
- **No album covers, game screenshots, film posters, KBTU logo or other trademarks** are copied or embedded. Works are represented by original artwork and a link to a legitimate page (official site, Steam, Bandcamp, Wikipedia or similar).
- Any asset added later gets a row here before it is committed.

## 5. Other people

- No photos of other people are used.
- Friends who used the Telegram bot and teammates of the Django + Angular project are not named.
- Artists, bands, studios and authors are mentioned only by the public title of their work, which needs no permission.

## 6. Privacy and ethical risk assessment

### 6.1 Oversharing
| ID | What could go wrong | Decision / mitigation |
|---|---|---|
| OS-1 | Grades leak through "achievement" wording (GPA, scholarship, exact OOP score, ranking in the Kazakh course) | P-05, P-08 omitted; OOP result phrased as "submitted with the maximum result" without a number. Release check: text search for GPA, digits next to "score/балл/ұпай". |
| OS-2 | Location data (housing, home address) | Omitted (P-09, P-19). Schools are named with the city only. |
| OS-3 | The student ID becomes public through the required subdomain format `<StudentID>.freedev.app` | Accepted: the format is required by the assignment. The ID is not repeated anywhere else on the site. |
| OS-4 | Sensitive journal contents (mood, health) | Only the existence and structure of the journal are described (P-14). |
| OS-5 | Grade values sitting in the repository rather than on the site | Exact values were removed from `CLAUDE.md` before the first commit (commit `2f947bb`). |

### 6.2 Copyright
| ID | What could go wrong | Decision / mitigation |
|---|---|---|
| CR-1 | Covers, posters or screenshots used to illustrate hobbies | Not allowed (EX-6). Works are shown as original pixel fan art drawn in code (A-08), recognisable by motif and colour but not copied from the image, plus a Wikipedia link for each. Residual risk: recognisable fan art is still inspired by protected designs; accepted for a non-commercial personal page, and any picture is replaced by the neutral template on request of a rights holder. |
| CR-2 | Fonts with unclear licences or loaded from a CDN | Only OFL fonts, self-hosted, licence file shipped (A-02). |
| CR-3 | AI-generated portrait with unclear usage rights | Tool identified: Google Gemini (A-01). Generated from the student's own photo, so no third-party likeness is involved; the student re-checks the current Google terms before launch. |
| CR-4 | AI-generated code copying licensed snippets | Code is small and project-specific; reviewed by the student; no third-party libraries. |

### 6.3 False claims
| ID | What could go wrong | Decision / mitigation |
|---|---|---|
| FC-1 | AI adds plausible but invented facts (extra skills, certificates, dates) | Every factual sentence is traced to a row in the student's data block. Facts without a source are removed, not guessed. |
| FC-2 | Inflating the sysadmin courses into a certification | Wording: "self-paced system administration courses based on Red Hat material, summer 2026". No certificate is claimed. |
| FC-3 | Approximate numbers presented as exact | "About 100 albums", "about 2 years of journaling" keep the word "about". |
| FC-4 | Stylised portrait presented as a real photograph | The alt text in all three languages says the portrait was stylised by AI from the student's photo (the visible caption was removed on 2026-12-05 at the student's request); this record and the asset table name the tool. |
| FC-5 | The salary joke read as a claim | Marked as a joke and followed by the real career goal (P-12). |
| — | Verification | The student reads every page in all three languages and signs off; sign-off recorded in `07-test-report.md`. |

### 6.4 Bias in generated text
| ID | What could go wrong | Decision / mitigation |
|---|---|---|
| BG-1 | Generic AI tone, marketing phrases | Stop-list and style rules (`CLAUDE.md` §7) applied; each text gets an "AI-style pass", logged in `08-ai-log.md`. |
| BG-2 | Kazakh text is a literal calque from Russian/English or uses wrong letters | Natural phrasing preferred over literal translation; doubtful phrases are marked for the student instead of guessed; Kazakh-specific letters checked on the deployed site (T-13). |
| BG-3 | The three versions say different things | Shared key set and glossary; translations are equivalent in meaning, not word-for-word copies. |
| BG-4 | Model guesses gender, age or background details | Only data-block facts are used; the site is written in the first person, in the student's voice. |

### 6.5 Account security
| ID | What could go wrong | Decision / mitigation |
|---|---|---|
| AS-1 | Hosting, FTP or email passwords committed to the repository | `.gitignore` excludes `.env*`, `ftp-credentials*`, `secrets*`, keys. Release check: text search for `password`, `api_key`, `token`, `ftp`. Passwords are kept in a password manager, never in files. |
| AS-2 | Credentials submitted in `04_Demo.txt` | The file contains only the public URL, commit ID and limitations. |
| AS-3 | Site served over plain HTTP | HTTPS subdomain used and tested (T-12); HTTP redirect if the host allows (BL-22). |
| AS-4 | GitHub or InfinityFree account takeover | Recommended to the student: unique passwords and two-factor authentication on GitHub and email (student action, not claimed as done). |
| AS-5 | Response plan if an account is compromised | 1) Change the password and revoke FTP accounts in the InfinityFree panel. 2) Check File Manager for files that are not in the release tag. 3) Re-upload the files from git tag `v1.0-launch`. 4) Check GitHub for unknown commits, keys and tokens; rotate them. 5) Note the incident in `09-launch.md`. |
| AS-6 | Loss of source code | Git history on GitHub + local copy; release tag. |

## 7. Contact method

- Published: email `oleguh123@gmail.com` and GitHub profile. Both were chosen by the student for publication.
- The form does not send data anywhere: after validation it opens the visitor's own mail client with a prepared draft (`mailto:`). The site has no server-side storage, so there is nothing to leak.
- Trade-off: the email address is visible to scrapers and may receive spam. Accepted by the student as a common practice for student portfolios; it is a public address, not a primary personal identifier.
- Not published: phone, address, messenger accounts.

## 8. Privacy statement (English text; kk/ru versions are `privacy.text` in `i18n/kk.json`, `ru.json`)

> **Privacy.** This site shows only what I chose to share: my studies, projects, hobbies and plans. My grades, phone number and address are not here on purpose. The site itself sets no cookies and uses no analytics or trackers; only the free host (InfinityFree) adds one technical cookie of its own (`__test`, against bots; found on the deployed site in T-12). Your browser stores two small settings, the language and whether sound is on, plus a couple of technical values while the tab is open (which side the next page slides in from, a cached cloud picture); none of it leaves your device. The contact form does not send anything by itself; it opens your own mail app with a draft that you decide whether to send.

## 9. Open items for the student

1. ~~Name of the AI tool used for the portrait~~ answered 2026-12-05: Google Gemini. Remaining: re-read the current Google generative AI terms before launch (A-01, CR-3).
2. Confirm the classification in section 2, especially P-07 (language levels public), P-08 (Kazakh course ranking omitted) and P-12 (salary joke public).
3. Enable two-factor authentication on GitHub and email (AS-4) if it is not on yet.
4. Proofread every Kazakh string in `i18n/kk.json` (risk BG-2); the text is AI-drafted. Then change the kk column in section 3 to `proofread by student`.
5. Check the one-line subject descriptions on the Education page (`edu.subj.*.d` keys). They describe typical course content, not a syllabus, so the student confirms each one matches what was actually taught (risk FC-1).
6. Confirm two jokes in your own voice: "Portal 2 and Left 4 Dead 2 are still sacred" (ru: «никто не отменял») (`act.games.text`) and the career line "big tech and 300k per nanosecond" (`plans.career.joke`).

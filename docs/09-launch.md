# 09 · Launch evidence (T8)

## 1. Release

| Item | Value |
|---|---|
| Public URL | **https://24b032091.freedev.app** |
| Host | InfinityFree, free plan, free subdomain on `freedev.app` (no domain bought, nothing paid) |
| Launch date | 2026-12-06 (first upload about 03:10 Asia/Almaty) |
| Site files deployed from | commit `f879686` (the files on the host are exactly `git archive` of that commit: `*.html`, `.htaccess`, `css/`, `js/`, `i18n/`, `assets/`; 31 files, 745 KB) |
| Release tag | `v1.0-launch` (the commit that adds this file; site files unchanged since `f879686`) |
| Repository | https://github.com/OlegUkhov/Software-Engineering-TSIS-1 |

## 2. How it was deployed

1. Student: InfinityFree account and the subdomain `24b032091.freedev.app` (student ID, as the task asks).
2. Student: FTP password written into `.tmp/ftp.netrc` on the laptop (git-ignored; never in the repository, the chat or `04_Demo.txt`).
3. Agent: `bash tools/deploy_ftp.sh rm …` removed the host's two placeholder files from `htdocs`; `bash tools/deploy_ftp.sh upload` uploaded the committed site files over FTP. The login runs over TLS (explicit `AUTH TLS`); the data channel is plain because Windows curl ends every TLS upload to this server with `451` (the files are public anyway).
4. HTTPS: nothing to request. The host serves its own certificate for `freedev.app` subdomains (ZeroSSL, valid to 2027-02-02, TLS 1.3); the panel told the student that a separate certificate for a free subdomain can no longer be requested.
5. After a fix found on the live site (§4) the same two commands deployed `f879686`.

## 3. Tests on the deployed site

| Test | Result |
|---|---|
| Full browser suite against the host (`BASE=https://24b032091.freedev.app EXTERNAL=1 node tools/run_tests.mjs`) | **16 / 16 tests, 268 checks**: all pages, all three languages, navigation and Back, form validation and `mailto:` in kk/ru/en, 360 / 768 / 1440 px, accessibility, 404, metadata, page weight, no failed requests, sound policy, light mode |
| `node tools/live_check.mjs https://24b032091.freedev.app` | **16 / 16**: certificate, HTTP → HTTPS, HSTS and security headers, `charset=UTF-8`, Kazakh letters (T-13), custom 404 for unknown URLs, `docs/`, `tools/`, `CLAUDE.md`, `README.md` not served; `/.git/` refused by the host |
| After the privacy fix: T-03 and T-04 on the host | pass (new text present in all languages, privacy frame fits at 360 px) |

Details: `07-test-report.md` T-12, T-13; traceability: `06-traceability.md`.

## 4. Found on the live site and fixed

**Host cookie.** InfinityFree's bot protection sets a cookie `__test` on the first visit and reloads the page once with `?i=1`. The privacy statement said "the site sets no cookies", true for our code but incomplete for the visitor. The statement (kk/ru/en) now adds that only the free host sets one technical cookie of its own against bots (commit `f879686`, redeployed, retested).

## 5. Screenshots (`docs/09-launch/`, taken from the live site in Chrome)

| File | What it shows |
|---|---|
| `home-desktop-en.jpg` | Home, 1440 × 900, English |
| `home-desktop-kk-language-switch.jpg` | the same page after clicking «Қаз» in the header: text, menu, footer and tab title in Kazakh |
| `home-mobile-ru.jpg` | Home on a 390 px phone (light mode), Russian |
| `education-desktop-ru.jpg` | Education, desktop, Russian |
| `education-mobile-kk.jpg` | Education on a phone, Kazakh letters (ә, ғ, қ, ң, ө, ұ, ү, і) |
| `privacy-desktop-en.jpg` | the privacy statement with the host-cookie sentence |

## 6. Hosting limitations (observed)

| Limitation | Effect | What we do |
|---|---|---|
| Bot protection answers non-browser clients (curl) with an empty reply and sets `__test` on the first browser visit, with one extra reload (`?i=1`) | `curl -I` cannot be used for checks; the first visit is a little slower | checks run in a real browser (`live_check.mjs`); cookie named in the privacy statement |
| No SSH, no build tools; FTP or the web file manager only | deploy = copy files | static site without a build step (C-2); `tools/deploy_ftp.sh` |
| FTP data over TLS fails with Windows curl (`451`) | upload must use TLS for the login only | documented in the script |
| Shared server; the FTP greeting reports restricted bandwidth | heavy traffic could be throttled | the site is light: about 600 KB first load on desktop including the merged deck (T-15) |
| Free subdomain belongs to the host (`freedev.app`) | no HSTS preload, no `includeSubDomains`, certificate renewed by the host | HSTS one day (exchange #7, finding 5) |
| New accounts need a few minutes before they answer | right after creating the account the site returned nothing | wait for "Active" |

### Known limitations of the site itself

| Limitation | Evidence | Status |
|---|---|---|
| On the student's phone the site renders slowly (D-03) | the student's check on the deployed site, 2026-12-06; emulation reaches 51–60 fps at 6× CPU slowdown, the device does not | open; not changed before the deadline (student's decision) |
| On the student's phone parts of the UI are misaligned (D-04) | the same check; automated 360 / 768 px checks pass | open; same decision |
| Safari / iOS not tested | no Apple device | open |

## 7. Still open after launch

- D-03 and D-04 on phones (above); Safari / iOS not tested.
- Kazakh proofreading by the student, in particular the two AI-written privacy sentences.
- Teacher checkpoints #01 … #05: see `02-backlog.md` §0.

# 02 · Product backlog and iteration plan

Version: 1.0 · Date: 2026-12-05 · Deadline: 2026-12-06 23:59:59
Method: a short Agile plan with two delivery iterations, MoSCoW priorities and T-shirt sizes (S ≈ under 1 h, M ≈ 1–3 h, L ≈ 3+ h). Items link to requirement IDs in `01-requirements.md`.

## 1. Backlog

| ID | Item | Links | Priority | Size | Iteration |
|---|---|---|---|---|---|
| BL-01 | Requirements baseline, user stories, acceptance criteria | all FR/NFR | Must | M | 0 |
| BL-02 | Privacy classification, content inventory, asset register, risk assessment | NFR-04, FR-09 | Must | M | 0 |
| BL-03 | Sitemap, desktop + mobile wireframes, UML (Mermaid/PlantUML), design decisions, glossary of terms | FR-01…FR-03 | Must | M | 0 |
| BL-04 | Semantic HTML skeleton for five pages + 404 with shared header/footer, skip link | FR-01, FR-02, FR-13, NFR-02 | Must | M | 1 |
| BL-05 | i18n engine: load JSON, apply `data-i18n` keys to text/attributes/meta, `<html lang>`, persistence, default-language logic | FR-03, FR-04 | Must | M | 1 |
| BL-06 | Dictionaries `kk.json`, `ru.json`, `en.json` with identical keys + key-parity check script | FR-03, NFR-07, NFR-09 | Must | L | 1 |
| BL-07 | Content of all pages from the student's data block (education timeline, subject groups, projects, activities, plans, privacy statement) | FR-05…FR-09 | Must | L | 1 |
| BL-08 | Base styles: design tokens, typography with self-hosted OFL fonts, layout grid, mobile-first breakpoints 360/768/1200+ | NFR-01, NFR-07 | Must | L | 1 |
| BL-09 | Navigation: active page marker, mobile menu with Esc/close, focus handling | FR-02, NFR-02 | Must | M | 1 |
| BL-10 | Contact form with localized validation and `mailto:` draft | FR-10, NFR-05 | Must | M | 1 |
| BL-11 | Portrait processing (rename, compress ≤ 250 KB, tinted overlay) and honest caption/alt | FR-05, NFR-06 | Must | S | 1 |
| BL-12 | README, AGENTS.md, LICENSE (MIT + asset credits) | NFR-07 | Must | S | 1 |
| BL-13 | Effect layer: parallax forest, cursor light, card tilt, iridescence, smoke filter, reveal, ripple; reduced-motion switch | FR-12, NFR-06 | Should | L | 1 → 2 |
| BL-14 | Web Audio sound kit (hover / click / language / page / menu) + persisted mute | FR-11 | Should | M | 2 |
| BL-15 | Original code-generated artwork for album / game / film cards | FR-08, AC-21 | Should | M | 2 |
| BL-16 | Traceability table and at least 12 executed tests incl. automated checks (html-validate, link check, key parity, secret/PII grep) | all AC | Must | L | 2 |
| BL-17 | Manual user test with at least one other person; record findings and fixes | NFR-03, T-16 | Must | S | 2 |
| BL-18 | Security and dependability review (HTTPS, CSP, input handling, secrets, backups) | NFR-05 | Must | S | 2 |
| BL-19 | Agentic code review, verify findings, log 3 accepted / 1 corrected / 1 rejected | T7 | Must | M | 2 |
| BL-20 | Deploy to InfinityFree, HTTPS check, run T-12…T-15 on the host, screenshots, tag `v1.0-launch` | C-1, FR-13 | Must | M | 2 |
| BL-21 | Reflection draft, assemble `01_Report.pdf`, `03_AI_Evidence.pdf`, `04_Demo.txt` | T8 | Must | M | 2 |
| BL-22 | HTTP → HTTPS redirect via `.htaccess` (if the free plan allows it) | NFR-05 | Could | S | 2 |
| BL-23 | Cursor light auto-drift on touch devices | FR-12 | Could | S | 2 |
| BL-24 | Additional languages (ja, zh, fr, tr, it) | — | Won't | — | — |
| BL-25 | Login / private gallery | EX-1 | Won't | — | — |

**Cut order if time runs short:** BL-23 → BL-22 → BL-15 (fall back to plain gradient cards) → parts of BL-13 (keep reveal + light, drop tilt/smoke) → BL-14 reduced to click + language sounds. Must items are never cut.

## 2. Iterations

### Iteration 0 · Analysis and design (2026-12-05, morning)
Goal: approved requirements and design before code generation.
Items: BL-01, BL-02, BL-03.
Exit: checkpoint #01 (requirements approval) and checkpoint #02 (design approval).

### Iteration 1 · Working prototype (2026-12-05)
Goal: all five pages with real content in three languages, navigation, language switching and the form working locally.
Items: BL-04 … BL-12, first part of BL-13.
Exit: checkpoint #03 (prototype review), local or first deployment.

### Iteration 2 · Quality and launch (2026-12-06)
Goal: polished effects and sound, executed tests, verified review findings, public HTTPS site, submission package.
Items: rest of BL-13, BL-14 … BL-22 (BL-23 if time allows).
Exit: checkpoint #04 (quality review) and checkpoint #05 (launch review); submission before 23:59:59.

## 3. Definition of Done for a backlog item

- The linked acceptance criteria pass and the test result is written in `07-test-report.md`.
- Text is present in kk, ru and en, with no raw keys.
- No placeholder text, TODO, unused code or secrets in the changed files.
- Committed with a descriptive message.

## 4. Checkpoint log

Filled in only from real teacher feedback; nothing here is invented in advance.

| Checkpoint | Date sent | Teacher feedback | Backlog changes made |
|---|---|---|---|
| #01 Requirements approval | — | — | — |
| #02 Design approval | — | — | — |
| #03 Prototype review | — | — | — |
| #04 Quality review | — | — | — |
| #05 Launch review | — | — | — |

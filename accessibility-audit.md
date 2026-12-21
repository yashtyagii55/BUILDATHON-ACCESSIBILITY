# Accessibility Audit — Buildathon 2027

## A. Project information

| | |
|---|---|
| **Project** | Buildathon 2027 — Accessibility Audit |
| **Website URL** | https://buildathon-accessibility.kesug.com/ (deployed by the project owner). My own scripted tests ran against the local files (`file://`); I could not fetch the live URL from my environment, so I have not verified that the deployed copy is identical to the files in this folder. |
| **Original website** | Single-page landing page for a two-day college hackathon (20–21 March 2027, Northfield Institute of Technology, Pune), organised by CodeForge Collective. Sections: header, hero, what you'll build, schedule, prizes, who can enter, sponsors, registration call-to-action, footer. Plain HTML5 + CSS3, no JavaScript, no images, no forms. |
| **Purpose** | Find real accessibility barriers for keyboard-only, screen-reader, low-vision and colour-blind users, fix them without changing the design, and retest. |
| **Source audited** | `index.html` (261 lines) and `style.css` (711 lines) from the supplied Task 1 zip. |

> **Read this first — what was and was not tested.** The brief asks for three test types. Only some could be performed in the environment this audit ran in (a cloud Linux sandbox with Chromium + Playwright, no internet for downloads, no screen reader):
>
> | Method | Status |
> |---|---|
> | Keyboard testing | **Done, scripted.** Real Tab/Enter key events driven by Playwright in Chromium. This is not a human at a keyboard. |
> | Automated testing | **Two kinds.** (1) My custom Playwright script, before and after fixes. (2) Two Lighthouse runs via PageSpeed Insights, supplied by the project owner, on the original and the fixed deployments (see F). No axe run exists. |
> | Screen reader (NVDA / VoiceOver) | **NOT performed.** Only Chromium's accessibility tree was inspected, which shows what a screen reader is *given*, not how it speaks it. |
>
> `evidence/before-lighthouse.jpg` and `evidence/after-lighthouse.jpg` are screenshots supplied by the project owner of real PageSpeed Insights runs, not produced by me. Section G lists what is still needed.

## B. Testing methods

### 1. Keyboard testing (scripted)
- **Tool:** Playwright 1.63 driving Chromium 158 at 1440×900. Script: `evidence/scripts/audit-checks.js`.
- **Method:** focus starts at the top of the page; `Tab` is pressed repeatedly with no mouse. For each stop the script records the element, its accessible name, computed outline (width/style/colour), outline contrast against the background, element size, and whether the sticky header covers it, and takes a screenshot. `Enter` was pressed on links (`evidence/scripts/sweep.js`) to confirm activation and focus behaviour. The walk ends when focus leaves the document, which also shows there is no keyboard trap.
- **Not covered:** Shift+Tab was not walked; Firefox and Safari were not used. Space was not tested on any control because the page has no `<button>`s (links activate on Enter only, by design).

### 2. Screen reader testing — NOT performed
- **No NVDA or VoiceOver run took place.**
- **Substitute (not equivalent):** Chromium's accessibility tree was dumped (`ariaSnapshot`) before and after. It shows roles, names, headings and landmarks as exposed to assistive technology. Findings from it are marked "accessibility tree" below. One finding (#11) rests on documented Safari/VoiceOver behaviour that I could not verify.

### 3. Automated testing (custom script — not Lighthouse / axe)
- **Tool:** `evidence/scripts/audit-checks.js` in Chromium 158.
- **Checks:** WCAG 1.4.3 contrast for every text element (colour composited over the real background, ratio computed with the WCAG formula; 4.5:1 normal, 3:1 large); `lang`, title, viewport; heading outline; landmarks; images; form controls; non-semantic click targets; `target=_blank`; `aria-label` vs visible text; list semantics; generated content; reduced-motion handling; horizontal overflow at 320/360/768/1440 plus a 320→1440 sweep in 8px steps; text-spacing stress (WCAG 1.4.12); target sizes.
- **Limit:** this covers far fewer rules than axe (~90) or Lighthouse. A clean result here does not mean axe/Lighthouse would be clean.
- **Raw data saved:** `evidence/before-results.json`, `evidence/after-results.json`.

## C. Problem and fix table

Severity: **BLOCKS THE USER** = prevents an important action · **MAKES IT HARD** = hinders navigation/understanding · **UNTIDY** = minor.

| No. | Problem | How Found | Severity | Fix Applied |
|---|---|---|---|---|
| 1 | Between about 704 and 792px wide (and a 1440px desktop at 200% zoom, which is 720px) the three prize cards overflow; the third card is cut off and `body{overflow-x:hidden}` stops anyone scrolling to it. Overflow reached +93px at 704px. | Width sweep + screenshot (`before-prizes-768px.png`) | MAKES IT HARD | `min-width:0` on `.prize-card`; prize amount now `clamp(1.8rem, 4.2vw, 2.6rem)` with `overflow-wrap`. No overflow from 320–1440px. |
| 2 | Every "Register" / "Register Now" link points to `#registration`. The final "Register Now" sits inside that section and links to itself, so nobody can actually register. There is no form or external registration URL. | DOM check + keyboard walk (Enter on Register scrolls to a section whose only action is the same link) | BLOCKS THE USER | **Not fixed.** No registration destination was supplied. See section E. |
| 3 | Prize tiers ("First/Second/Third Prize") were `<p>` elements, so heading navigation skips them. | Accessibility tree | MAKES IT HARD | Changed to `<h3 class="prize-rank">` under the Prizes `<h2>`; CSS keeps the look identical. |
| 4 | None of the 7 `<section>`s had an accessible name, so they are not exposed as landmarks/regions. | Accessibility tree | UNTIDY | `aria-labelledby` pointing at each section's heading. |
| 5 | Sponsor initials (N, Q, P, L, O) in the logo tiles were read out before each sponsor name. | Accessibility tree | UNTIDY | `aria-hidden="true"` on `.sponsor-mark`. |
| 6 | The decorative ✓ drawn by CSS on "Who can enter" items appeared in each list item's text ("✓ Open to students…"). | Accessibility tree + computed `::before` content | UNTIDY | `content: "\2713" / ""` (empty alt text) with the old declaration kept as fallback. |
| 7 | The "→" in "View the schedule →" was part of the link name. | Accessibility tree | UNTIDY | Arrow wrapped in `<span aria-hidden="true">`. |
| 8 | Instagram/LinkedIn/GitHub links open a new tab with no warning. | DOM check + code review | UNTIDY | Added visually hidden "(opens in a new tab)" text. |
| 9 | Logo link's `aria-label` ("Buildathon 2027 home") did not contain its visible text ("Buildathon 2027 by CodeForge Collective"), against WCAG 2.5.3 Label in Name. | DOM check (computed) | UNTIDY | Label is now "Buildathon 2027 by CodeForge Collective, home". |
| 10 | No skip link; header controls come before content. (Landmarks do give a bypass route, so this is a convenience gap.) | Keyboard walk + DOM check | UNTIDY | Added "Skip to main content" as first focusable element; `main` has `tabindex="-1"` so focus moves there. |
| 11 | All six `<ul>` lists use `list-style:none`. Safari/VoiceOver is documented to drop list semantics in that case. | Code review only. **Not verified in VoiceOver.** | UNTIDY | `role="list"` on each `<ul>`. |
| 12 | Smooth scrolling and a hover/focus `translateY` animation ignored `prefers-reduced-motion`. | CSS review; computed `scroll-behavior` under emulated reduced motion | UNTIDY | Added `@media (prefers-reduced-motion: reduce)` block; verified `scroll-behavior` becomes `auto`. |

**Checked and found fine (not counted as findings):** `lang="en"`; descriptive title; viewport meta; exactly one `h1` and a clean h1→h2→h3 outline; header/nav/main/footer landmarks; all text contrast ≥ 7.02:1 (lowest values are sponsor descriptions); every focus outline is a 3px accent line at 14.61:1 against the dark background; no sticky-header obscuring of focused items; no horizontal scroll at 320 or 360px; no clipping under WCAG 1.4.12 text spacing; no images, forms, or clickable `div`/`span`s exist, so the brief's image-alt, form-label and semantic-button checks had nothing to apply to.

## D. Detailed fixes

1. **Prize card overflow (#1):** cards can now shrink and the large amounts scale with the viewport, so all three prizes are readable at tablet widths and at 200% zoom.
2. **Prize headings (#3):** prize tiers are real headings, so screen-reader users can jump between them.
3. **Section names (#4):** each section is exposed as a named region matching its visible heading.
4. **Decorative glyphs hidden (#5, #6, #7):** sponsor initials, the CSS tick and the arrow no longer pollute spoken text.
5. **New-tab notice (#8):** screen-reader users are told external links open in a new tab; sighted layout is unchanged.
6. **Label in Name (#9):** speech-control users can say the visible words to activate the logo link.
7. **Skip link (#10):** appears only on keyboard focus (accent pill, 17.32:1) and moves focus to `<main>`.
8. **List roles (#11):** list semantics are kept where CSS removes the bullets.
9. **Reduced motion (#12):** users who ask for less motion get instant scrolling and no hover movement.
10. **Focus rule:** the focus ring now uses a `--focus-color` variable and applies to any `:focus-visible` element (previously `a` only), so future buttons or fields are covered. No visible change today.

Design, content, branding, layout and behaviour are otherwise untouched: full-page screenshots at 360px and 1440px are pixel-identical to the original.

## E. Accessibility issues not fixed

| What remains | Why it could not be fixed | What is required |
|---|---|---|
| **#2: Register buttons lead nowhere.** | The source contains no registration form or URL, and inventing one would be fabricating a feature. | Supply the real registration link (e.g. a form URL) or approve building a form. If a form is built it needs `<label for>` on each field, required-field indication, and accessible error messages, then a retest. |
| **No NVDA / VoiceOver testing.** | No screen reader was available in the test environment. | A person with NVDA (Windows) or VoiceOver (Mac) walks the page and records results in section G. |
| **SEO score fell from 100 to 91 after the fixes; cause unknown.** | The failing audit isn't visible in the supplied screenshots. | Expand the SEO section of the PageSpeed report for the fixed site, identify the failing audit, then fix it or document it as a hosting issue. Also no axe run exists; run axe DevTools on both versions. |
| **Deployed copy not verified by me.** | The live site was not reachable from my environment. | Confirm via View source that the live page has the skip link and `h3.prize-rank`. Free hosts sometimes inject scripts or banners; if so, note them. |
| **Only Chromium was used.** | No Firefox or Safari in the environment. | Smoke test in Firefox and Safari. Note: browsers without support for the `content: "✓" / ""` syntax (Firefox older than 128, for example) fall back to the old declaration and may still announce the tick. |
| **Finding #11 unverified.** | Depends on VoiceOver/Safari behaviour. | Confirm with VoiceOver on Safari. |

## F. Final test results

### Keyboard (scripted, after fixes)
- 10 focus stops reached in a logical order: Skip link → logo → Register → Register Now → View the schedule → Register Now (registration section) → email → Instagram → LinkedIn → GitHub. Focus then left the document: no keyboard trap.
- All 10 show a 3px outline; lowest outline contrast is 14.61:1 (skip link 17.32:1).
- Enter on the skip link moves focus to `<main>`; Enter on in-page links updates the hash and scrolls.
- Before: 9 stops, same outline quality, no skip link. Evidence: `evidence/before-keyboard-audit.png`, `evidence/after-keyboard-audit.png`.

### Screen reader
- **Not performed.** Accessibility-tree comparison only (see B.2). After fixes the tree shows 7 named regions, 3 prize headings, no sponsor initials, no ✓/→ in names, "(opens in a new tab)" on external links.

### Automated (custom script, not Lighthouse/axe)
- After: 0 text-contrast failures across 100 text elements (lowest 7.02:1); 1 `h1`; 7/7 named sections; 0 horizontal overflow at 320, 360, 768, 1440 and across the 320–1440 sweep; `scroll-behavior:auto` under reduced motion.
- Summaries: `evidence/before-automated-checks.png`, `evidence/after-automated-checks.png`. Reflow comparison: `evidence/before-prizes-768px.png`, `evidence/after-prizes-768px.png`.
- **Lighthouse (PageSpeed Insights, mobile, Lighthouse 13.8.0, emulated Moto G Power, slow 4G), supplied by the project owner:**

| | Before | After |
|---|---|---|
| URL | https://buildathon-2027.kesug.com/ (original, as labelled by the owner) | https://buildathon-accessibility.kesug.com/ (fixed) |
| Run time (IST) | 20 Dec 2026, 8:28 PM | 20 Dec 2026, 8:24 PM |
| Performance | 97 | 98 |
| **Accessibility** | **100** | **100** |
| Best Practices | 100 | 100 |
| SEO | 100 | **91** |
| Evidence | `evidence/before-lighthouse.jpg` | `evidence/after-lighthouse.jpg` |

  - **Lighthouse accessibility did not change (100 → 100).** The original already scored 100, so none of the 12 findings above would have been caught by the Lighthouse accessibility score; they came from the manual/scripted checks and tree inspection. This is exactly why the brief says not to chase the score.
  - **SEO went from 100 to 91 and I do not know why.** The failing audit is not visible in the screenshot. The only head/SEO-relevant markup I did not touch is the title and meta description (unchanged). Possible causes include the different host/subdomain (for example a robots.txt or header difference on the free host) or something in my changes, and I cannot tell which without the report's SEO section. It is recorded as an open item.
  - Performance differences (97 vs 98) are within normal run-to-run variation; the two runs were also on different hosts and four minutes apart.
  - I could not fetch either live site, so I have not verified that each deployment matches the files it is meant to.
- **No axe findings are claimed.**

### Remaining limitations
Items in section E. Nothing else known at the time of testing, but known is not the same as none exist: the tests above are narrower than a full human audit.

## G. Still to do by a person (to finish the brief)

- [ ] Run NVDA or VoiceOver through headings, landmarks, links, prize cards, sponsors; record what was heard.
- [x] Lighthouse on the fixed, deployed page (`evidence/after-lighthouse.jpg`).
- [x] Lighthouse on the original site (`evidence/before-lighthouse.jpg`).
- [ ] Find out why SEO dropped from 100 to 91 (expand the SEO section in PageSpeed Insights).
- [ ] Do one manual Tab-through in a real browser (including Shift+Tab).
- [x] Deployed; URL added.
- [ ] Provide the registration destination (issue #2).

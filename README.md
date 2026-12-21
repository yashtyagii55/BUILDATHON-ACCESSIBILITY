# Buildathon 2027 — Accessibility Audit

Accessibility audit and fixes for the Buildathon 2027 landing page (a two-day college hackathon, 20–21 March 2027, Pune). The site was **audited before any change and retested after the fixes**. The original design, content and layout are preserved; the 360px and 1440px renders are pixel-identical to the original.

**Live website:** https://buildathon-accessibility.kesug.com/
**Audit report:** [`accessibility-audit.md`](accessibility-audit.md)

## Accessibility improvements
- Fixed prize cards being cut off at about 700–800px wide and at 200% zoom.
- Prize tiers are now real headings; every section is a named region.
- Skip link, plus a focus style that covers any focusable element.
- Decorative glyphs (sponsor initials, ✓, →) hidden from screen readers.
- External links announce "opens in a new tab"; logo link's name contains its visible text.
- `role="list"` kept on bullet-less lists; `prefers-reduced-motion` respected.
- Already good and left alone: contrast (lowest 7.02:1), heading outline, landmarks, `lang`, title, focus outlines.

## Testing methods
1. **Keyboard:** scripted Tab/Enter walk in Chromium (Playwright), with focus screenshots.
2. **Screen reader:** **not performed** (no NVDA/VoiceOver available). Chromium accessibility tree inspected instead.
3. **Automated:** custom Playwright/Chromium script (contrast, structure, reflow, reduced motion). **Not Lighthouse or axe**. Separately, Lighthouse (PageSpeed Insights, mobile) was run on the original and fixed deployments: Accessibility 100 before and 100 after, Performance 97 → 98, Best Practices 100 → 100, **SEO 100 → 91 (cause not yet identified)**. The Lighthouse accessibility score did not move because the original already scored 100; the real fixes came from the manual and scripted checks. No axe run was done.

Known open items (details in the audit): the Register buttons have no real destination yet, a screen reader run still needs doing by a person, and the SEO score dropped from 100 to 91 after the fixes with the cause not yet identified.

## Technologies
HTML5, CSS3. No JavaScript, no frameworks. Test tooling: Node.js, Playwright, Chromium.

## File structure
```
BUILDATHON-ACCESSIBILITY/
├── index.html
├── style.css
├── accessibility-audit.md
├── README.md
└── evidence/
    ├── before-keyboard-audit.png / after-keyboard-audit.png
    ├── before-lighthouse.jpg / after-lighthouse.jpg
    ├── before-automated-checks.png / after-automated-checks.png
    ├── before-prizes-768px.png / after-prizes-768px.png
    ├── before-results.json / after-results.json
    └── scripts/            (the test scripts that produced the evidence)
```
`before-lighthouse.jpg` and `after-lighthouse.jpg` are PageSpeed Insights screenshots supplied by the project owner.

## How to run
Open `index.html` in a browser, or serve the folder (`python3 -m http.server`). To rerun the checks: `NODE_PATH=<path to playwright> node evidence/scripts/audit-checks.js index.html evidence/after-results /tmp/shots`.

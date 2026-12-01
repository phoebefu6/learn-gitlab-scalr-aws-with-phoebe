# Agent brief - shared by every fan-out page of learn-gitlab-scalr-aws-with-phoebe

You are writing ONE static HTML session page. No servers, no npm. **If your target file already
exists on disk, do not write it; report that and stop.** Write the file, return its path and one
line of coverage. No HTML in your reply.

## Read first, in this order

1. The template page. Copy its structure, classes, SVG grammar and quiz markup EXACTLY, including
   4 options per quiz question:
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-gitlab-scalr-aws-with-phoebe/courses/01-the-deploy-path-end-to-end.html`
   (Session 6 shows the bench page and a decision-tree figure:
   `.../courses/06-approvals-drift-and-the-policy-gate-bench.html`; read it for rhythm only.)
2. The source map: every verified fact, per-session coverage, seams, the "not covered" list and the
   bench canon. Use ONLY its facts; for exact quotes and URLs read the numbered facts in
   `materials/source-notes.md` (S1.1 ... S15.5). Never invent a Scalr feature, setting name,
   permission or claim name. A fact not in those two files is either cut or written as uncertainty.
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-gitlab-scalr-aws-with-phoebe/materials/official-course-map.md`
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-gitlab-scalr-aws-with-phoebe/materials/source-notes.md`
3. The stylesheet `:root` block (first 30 lines) for palette tokens:
   `/Users/phoebe.fu/Documents/claude_work/github_repo/learn-gitlab-scalr-aws-with-phoebe/assets/style.css`
4. If your page has a widget (`data-mode` named in your outline), read the matching mount function
   in `assets/pac-live.js` and the data in `assets/pac-sample.js` so every number you quote is one
   the widget prints.

## Page skeleton (keep every component)

toolbar (crumb EXACTLY `<a href="../index.html">learn-gitlab-scalr-aws-with-phoebe</a> / Session N of 6`,
#toggle-all, #zoom-toggle) · masthead (eyebrow "Learn Platform as Code: GitLab, Scalr, AWS with Phoebe · Session N of 6",
h1 with one `<span class="accent">`, .sub, .chip-row with the level chip (🟡 Core for sessions 2-3,
🟠 Stretch for 4-5), the two audience chips copied from page 1, the time chip "45 min", .agenda a1-a4)
· main.wrap · section#intro (Part 0 "Where we start": kicker, .lede, the .legend pills copied from page 1,
.callout.win "★ What you walk out with tonight.") · 3 Parts, each `section.section#part-N` with
section-kicker (klabel "Part N · covers ...", h2, `.tag.concept "5 min live"`), a `.lede`, ONE
figure, 3 `details.card` accordions (summary: `.mode.live` or `.mode.self`, title, `.mini`,
`.caret ▶`), one `.callout.example` with `span.ex-pill` "Real world" per Part · section#demo-1
Build-along (klabel "Build-along", kicker `.tag.demo "★ 22 min · everyone builds"`, .lede, ONE figure,
`.steps > .step`, most steps with a `.prompt-box.good` carrying a `span.label` that starts "★ Step N · ";
illustrative config, CLI or run output labelled "(illustrative)" or "(constructed)"; a `.callout.tip`)
· section#exercise Homework (klabel "Homework", h2 "Before session N+1", `.tag.exercise "30 min"`, ol of 4)
· section#quiz (klabel "Check yourself", h2 "Three questions", the passport line, 3 x
`.quiz-q data-answer="0-based"`, `p.qtext`, 4 x `button.qopt` "A · ...", `p.qwhy`; one `p.quiz-score`
after the last; vary the correct letter) · section#official, klabel "Sources covered", h2 EXACTLY
"What this session teaches, and where it came from", `.covered > .covered-row` (pill solid ✓ / light ◐
+ name + note), then the `.mono` line EXACTLY "Every fact on this page, and its verification tier, is
recorded in the course's source map." · section.cheat#cheatsheet (h3 "Session N cheat sheet <span>· pin this</span>",
.grid-2 of six .cheat-item) · `.callout.next` with `.nx-pill` "Next session" · footer.pagefoot ·
scripts at the end EXACTLY:
```
<script src="../assets/pac-sample.js?v=1"></script>
<script src="../assets/pac-live.js?v=2"></script>
<script src="../assets/app.js?v=1"></script>
```

Head: page 1's social meta block with this page's own title/description/url;
`<title>Session N · <Title> - learn gitlab scalr aws with phoebe</title>`;
`<link rel="stylesheet" href="../assets/style.css?v=2">`. Nothing else external.

First `details.card` in Part 1 is `open`; no other. Sentence case headings. Warm practitioner voice,
concrete, never dry. Inside prompt-boxes escape `&` `<` `>`. 450 to 650 lines is guidance about depth,
never a target.

## Hard rules (a violation is rework)

- NEVER an em dash or en dash, anywhere (prose, code, aria-labels, comments). Hyphen only.
- NEVER a cross mark (✗ ✘ ✕ ❌ ×) anywhere, including figures and prompt boxes: say the state in words
  ("refused", "not admitted"). A tick-vs-cross pair in a figure is a defect.
- No meta text: never "this course", "in this course", "the course teaches", "banned here". State the
  professional norm directly with its reason. "session 5" cross-references are fine.
- Attribution "by Phoebe Fu". Never "built with" a tool.
- Browser only, NO accounts: never tell the learner to log in, sign up, open their account or run a
  command against a real service. Build-alongs are config/HCL/YAML/Rego/JSON read and written on the page.
- Every number comes from the map or is labelled constructed; constructed output says "your output
  will differ" where it could be mistaken for a real run.
- Contested evidence: teach the disagreement, never resolve it (VCS-driven vs CLI-driven runs; hard
  gates vs advisory in fast-moving teams).
- Scalr is a real vendor: describe documented features only; no endorsement words ("best", "leading",
  "powerful", "seamless").
- Never "lottery" or "lotteries". Default to English words.
- Running case: every Ironbark mention is "Constructed Ironbark Freight example" or "(constructed)".
  AWS account ids only 111122223333 (dev) and 444455556666 (prod). Scalr account `ironbark`, environments
  `dev`, `prod`; workspaces `dev-lake`, `prod-lake`, `prod-reporting`; GitLab projects
  `ironbark/platform-infra`, `ironbark/policies`, `ironbark/data-app`; roles `ironbark-scalr-dev`,
  `ironbark-scalr-prod`, `ironbark-scalr-reporting`; audience `ironbark-aws`; policy groups
  `prod-guardrails`, `dev-guardrails`. Never Phoebe's own work, employers or clients.
- Titles, widget ids and class names must not collide with siblings: do not use "plan simulator",
  "reviewer's checklist", "The gate, rehearsed on your laptop", or class/id prefixes awf-, xas-, gtl-.
  Widgets on these pages are only `<div class="pac-bench" data-mode="..."></div>`.
- Seams: never reteach HCL, state concepts, plan symbols (learn-terraform), .gitlab-ci.yml basics,
  variables, rules/needs, environments (learn-gitlab b3-b6), trust-policy basics (learn-aws-foundation s4),
  IAM policy syntax (learn-aws b2). One-line recap + absolute link, then move on.

## Figure grammar (hand-drawn, every figure)

Palette, ONLY these hexes (no invented greys): ink `#2B1710` · muted `#6B4A3D` · accent-text/axis `#983403`
· primary `#AB3B03` · deep `#6A2402` · soft `#F2C7AE` · tint `#FFF2EA` · hairline `#F4E5DD` · faint `#E2CBBF`
· contrast teal `#6CCFC4` (a FILL only, behind ink text) · teal ink `#0E6660` · `#FFFFFF` · universal reds
`#991B1B` `#FEF2F2` `#FCA5A5` only for a wrong-way panel.

- `<figure class="zoomable">` > `<svg viewBox="0 0 880 H" xmlns="http://www.w3.org/2000/svg" role="img"
  aria-label="the data, not the shape">` > `<defs>` + `<style>` + content, then
  `<figcaption>🔍 Click to zoom - takeaway</figcaption>`. Grow H, never W.
- Prefix unique per figure: `s<N><letter>` (s2a, s2b, s2c, s2d for page 2's four figures), used for every
  class and id (filter `s2aSk`, pattern `s2aHc`, marker `s2aAr`, classes `.s2aH` etc.).
- `<defs>` holds three things with the figure prefix P: a wobble filter `id="PSk"`
  (`feTurbulence type="fractalNoise" baseFrequency="0.02" numOctaves="2" seed="<int>"` +
  `feDisplacementMap scale="2.4" xChannelSelector="R" yChannelSelector="G"`, `x="-3%" y="-3%"
  width="106%" height="106%"`), a hachure pattern `id="PHc"` (7x7 userSpaceOnUse, rotate(-38), one
  `#AB3B03` line, opacity .5), an open arrowhead `id="PAr"` (path `M1 1 L9 5 L1 9`, fill none, ink stroke
  1.6). ALL shapes sit inside ONE `<g filter="url(#PSk)" fill="none" stroke="#2B1710" stroke-width="2"
  stroke-linecap="round" stroke-linejoin="round">`; rects carry a tiny rotation (-4 to 4 degrees for
  hand-placed items, under 1 for panels). Fills: white, tint `#FFF2EA`, the hachure for "the pile" or
  "the data", and teal `#6CCFC4` ONLY for the one thing the figure is about. Text classes: `.PH` 800 12px
  ink heading · `.PL` 600 12px ink label · `.PS` 400 11px muted · `.PV` 800 16-20px deep value · `.PA`
  700 11px `#983403` axis caption · `.PN` 400 12px muted note. Text on the teal fill uses ink, never muted
  (add `style="fill:#2B1710"` to a `.PS` on teal). Text on a hachure fill sits on a small white rect.
- ALL `<text>` outside any filtered group, sans stack, never below 10.5px.
- Fit: max chars ≈ (box width - 20) / 7 at 12px, 6.4px/char at 11px; full-width note under 110 chars;
  40px between neighbouring labels; bottom note 22px below the last row, H clears it by 8px. No line,
  arrow or curve may cross a label (the gate flags line-through-text): route arrows in the gaps between
  boxes and put axis/lane captions where no connector passes. When in doubt, shorten.
- Floor: one figure per Part plus one in the build-along (4 per page). Draw the MECHANISM (where the
  token comes from and which condition reads it; which scope's value wins; which commit path triggers
  which run; which actions list a rule reads), never a metaphor, never decoration.

## Voice and honesty

Every Part gets a "Real world" callout built from a documented fact in the map (a quote from Scalr,
GitLab, AWS, OPA or HashiCorp docs, with the source named), never an invented incident presented as
real. Constructed Ironbark material says "constructed". Things the map lists as not verified (GitLab
commit status from Scalr, `/scalr approve` on GitLab, keyless GitLab CI to the Scalr API, the body of
Scalr's example .gitlab-ci.yml, a bare `*` sub being rejected by IAM) are stated as not documented / not
verified, never as fact. Two Scalr doc defects (session 4): the sub snippet typo and the trailing comma.

## Cross-links (absolute URLs)

- Learn Terraform s3 state: https://phoebefu6.github.io/learn-terraform-with-phoebe/courses/03-state-is-the-source-of-truth.html
- Learn Terraform s5 plan reading: https://phoebefu6.github.io/learn-terraform-with-phoebe/courses/05-read-a-plan-like-a-reviewer.html
- Learn Terraform s6 plan on PR / where Terraform runs / licence split: https://phoebefu6.github.io/learn-terraform-with-phoebe/courses/06-plan-on-pr-apply-on-merge.html
- Learn GitLab b3 first .gitlab-ci.yml: https://phoebefu6.github.io/learn-gitlab-with-phoebe/courses/b3-first-gitlab-ci-yml.html
- Learn GitLab b4 variables: https://phoebefu6.github.io/learn-gitlab-with-phoebe/courses/b4-variables-artifacts-cache.html
- Learn GitLab b5 rules and needs: https://phoebefu6.github.io/learn-gitlab-with-phoebe/courses/b5-rules-needs-dag.html
- Learn GitLab b6 environments: https://phoebefu6.github.io/learn-gitlab-with-phoebe/courses/b6-environments-deployments.html
- AWS Foundation s4 roles, trust and OIDC: https://phoebefu6.github.io/learn-aws-foundation-with-phoebe/courses/04-roles-trust-and-oidc.html
- Learn AWS b2 IAM policies as code: https://phoebefu6.github.io/learn-aws-with-phoebe/courses/b2-iam-policies-as-code.html
- Hub: https://phoebefu6.github.io/learn-with-phoebe/

## Footer chain and session titles

Footer left: `Session N of 6 · learn-gitlab-scalr-aws-with-phoebe · by Phoebe Fu &nbsp;·&nbsp; 📚 <a href="https://phoebefu6.github.io/learn-with-phoebe/">Learn with Phoebe ↗</a>`
Footer right: `<a href="<prev file>">← Prev: <prev title></a> &nbsp;·&nbsp; <a href="<next file>">Next: <next title> →</a>`

Session titles (exact; h1 = title with one accent span):
1. 01-the-deploy-path-end-to-end.html · The deploy path, end to end
2. 02-accounts-environments-workspaces.html · Scalr's shape: account, environments, workspaces
3. 03-wiring-gitlab-to-scalr.html · Wiring GitLab to Scalr
4. 04-oidc-replaces-stored-keys.html · OIDC replaces stored keys
5. 05-policy-checks-stop-a-bad-plan.html · Policy checks stop a bad plan
6. 06-approvals-drift-and-the-policy-gate-bench.html · Approvals, drift and the policy gate bench

## Before you return

grep your file for `—`, `–`, `✗`, `✘`, `✕`, `×`, `this course`, `lottery`, `log in`, `sign in`;
count `<details` vs `</details>`, `<section` vs `</section>`, `<svg` vs `</svg>`: each pair equal.

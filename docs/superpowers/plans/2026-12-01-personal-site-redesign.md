# Personal site redesign: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the 2019 one-page site with an Astro static site: a plain home page
plus seven views (status, api, bot, line, card, 1999, receipt), fed by
hand-kept YAML and a daily GitHub snapshot.

**Architecture:** `scripts/fetch-github.mjs` writes `src/data/github.json`. `src/lib/*.ts`
holds every derived value as a pure, tested function. Each page under `src/pages/` has
its own scoped styles and reads data only through `src/lib/data.ts`. One workflow
does the fetch, the snapshot commit and the build, and deploys from `master` only.

**Tech Stack:** Astro 7, TypeScript, vitest 5, `yaml` 2, GitHub Actions
(`actions/upload-pages-artifact`, `actions/deploy-pages`), giscus.

**Spec:** `docs/superpowers/specs/2026-12-01-personal-site-redesign-design.md`

## Global Constraints

- Every displayed figure comes from `work.yaml`, `profile.yaml`, `stories.yaml` or
  `github.json`. Nothing is invented.
- Never create a `/MusicBot` route or folder in the site.
- Hand-written copy carries `draft: true` until Arif approves it. With
  `STRICT_COPY=1` (set on `master` deploys), the build fails if any rendered copy is
  still a draft.
- GitHub activity is never shown as day-job activity. The day-job row has no bars.
- Responsive to 360px, visible focus, `prefers-reduced-motion` respected, readable
  contrast.
- Generic chat styling only. No Discord branding, no company logos.
- Commits carry no AI attribution lines.
- Deploy runs only on `master`. Pages settings are not changed by this plan.

## Review Focus

1. **GitHub fetch fails or returns an empty list.** The last good `github.json` is
   kept, the script exits non-zero, and the build still works. Test:
   `validateSnapshot` rejects an empty repo list (Task 2).
2. **No public push in the activity window, or no token.** Status, bot `!np` and
   receipt must render without a latest push. Test: `latestPush` returns `null`;
   `sleepStatus(null)` returns `'unknown'` (Task 1).
3. **A new job added with `end: null` while the old current job still has
   `end: null`.** Treat the latest `start` as current. Test: `currentRole` picks the
   newest start (Task 1).
4. **Push timestamps near midnight and DST.** The sleep window uses
   America/New_York, not the build machine's zone. Test: `2026-07-01T06:30:00Z`
   (2:30 AM EDT) is an outage; `2026-12-01T10:30:00Z` (5:30 AM EST) is fine (Task 1).
5. **Strict copy check.** A shipped view with draft copy must fail the strict build.
   Test: `findDrafts` finds nested `draft: true` (Task 1).

---

## File map

```
astro.config.mjs, package.json, tsconfig.json, vitest.config.ts
src/data/work.yaml        roles: company,title,start(YYYY-MM),end(YYYY-MM|null),location,mode,kind(software|apprenticeship|early),blurb{text,draft}
src/data/profile.yaml     name, headline, city, bio{text,draft}, bio1999{text,draft}, photo:null, links, education[], languages[], hobbies[], certifications[], featured[], handProjects[], siteSince
src/data/stories.yaml     incidents[{title,body,date,draft}], facts[{text,draft}], bot{about,hobbies}{text,draft}
src/data/github.json      snapshot written by fetch script (shape in Task 2)
src/lib/dates.ts          ym parsing, durations, NY-time helpers
src/lib/data.ts           loaders + derived selectors
src/lib/copy.ts           findDrafts, assertNoDrafts
src/lib/views.ts          VIEWS registry
src/components/Base.astro, SwitcherBar.astro, PhotoPlaceholder.astro, ProjectList.astro
src/pages/index.astro, status.astro, api.astro, bot.astro, line.astro, card.astro, 1999.astro, receipt.astro
src/pages/api/[endpoint].json.ts
scripts/fetch-github.mjs, scripts/github-lib.mjs, scripts/check-dist.mjs
tests/*.test.ts
.github/workflows/refresh-and-deploy.yml
```

### Task 1: Scaffold, data files, derived-data library

**Files:** project config, `src/data/{work,profile,stories}.yaml`, `src/lib/{dates,data,copy,views}.ts`, `tests/data.test.ts`, `tests/copy.test.ts`

**Produces:**
- `parseYm(s: string): Date`
- `monthsBetween(a: Date, b: Date): number`
- `nyHour(iso: string): number`
- `daysBetween(aIso: string, bIso: string): number`
- `currentRole(roles: Role[]): Role` (newest `start` among `end === null`, else newest)
- `rolesByKind(roles, ...kinds): Role[]` (newest first)
- `totalExperienceYears(roles: Role[], now: Date): number` (sum of `software` role
  months, divided by 12, floored)
- `sleepStatus(iso: string | null): 'outage' | 'ok' | 'unknown'` (outage when the NY
  hour is in [1, 5))
- `latestPush(gh: Snapshot): Push | null`
- `featuredProjects(profile, gh): Project[]` (featured repos with live stats, then
  `handProjects`)
- `otherRepos(profile, gh): Repo[]` (non-fork, not featured, sorted by stars desc
  then pushed desc)
- `findDrafts(obj: unknown, path?: string): string[]`
- `assertNoDrafts(obj: unknown, label: string): void` (throws when `STRICT_COPY=1`
  and drafts exist)
- `VIEWS: {id, path, label, hero, shipped}[]`, plus `shippedViews()`
- `site(): SiteData` (all loaded data, memoized)

- [ ] Write tests:
  - `currentRole` returns Susquehanna, including when a second `end:null` role with
    an older start exists.
  - `totalExperienceYears` on the seeded roles at `2026-12-01` equals the floored sum
    of the software months.
  - `sleepStatus('2026-07-01T06:30:00Z') === 'outage'`.
  - `sleepStatus('2026-12-01T10:30:00Z') === 'ok'`.
  - `sleepStatus(null) === 'unknown'`.
  - `latestPush` on an empty snapshot returns `null`.
  - `otherRepos` excludes forks and featured repos.
  - `findDrafts({a:{draft:true,text:'x'}})` returns `['a']`.
- [ ] Run `npx vitest run`. Expect FAIL.
- [ ] Implement. Seed the YAML with the spec's tables. All bios, blurbs, stories and
  facts are drafted from real facts with `draft: true`.
- [ ] Run `npx vitest run`. Expect PASS. Commit `feat: scaffold astro site and data layer`.

### Task 2: GitHub fetch script with fallback

**Files:** `scripts/github-lib.mjs`, `scripts/fetch-github.mjs`, `tests/github.test.ts`

**Produces:** this snapshot shape:

```
{ fetchedAt, lastChecked, user,
  repos:[{name,description,stars,language,pushedAt,fork,url,archived}],
  releases:{[repo]:[{tag,name,date,url}]},
  latestPush:{repo,message,date,url}|null,
  activity:{window:{from,to}, byRepo:{[repo]:{[YYYY-MM-DD]:count}}} }
```

- `normalizeRepos(raw)`, `validateSnapshot(s): string[]` (errors),
  `mergeKeepalive(prev, next, now)`
- `lastChecked` is rewritten only when the data changed or when the previous value
  is 30 or more days old, so commits happen only when needed.

- [ ] Write tests:
  - `validateSnapshot` errors on `repos: []` and on a missing `fetchedAt`.
  - `mergeKeepalive` keeps the previous `lastChecked` when the data is equal and the
    value is under 30 days old.
  - `mergeKeepalive` refreshes `lastChecked` at 30 days.
- [ ] Implement.
  - REST: `/users/{u}/repos?type=owner&per_page=100`, `/repos/{u}/{r}/releases?per_page=10`
    for featured repos, `/repos/{u}/{r}/commits?per_page=1` for the most recently
    pushed non-fork repo.
  - GraphQL: `contributionsCollection(from,to){commitContributionsByRepository(maxRepositories:25){repository{name} contributions(first:100){nodes{occurredAt commitCount}}}}`
    over 90 days. Skip it when there's no token.
  - The token comes from `GH_TOKEN` or `GITHUB_TOKEN`.
  - On any validation error: print the errors, leave the file untouched, exit 1.
  - The output omits volatile fields so the diff stays quiet.
- [ ] Run tests (PASS), then `GH_TOKEN=$(gh auth token) node scripts/fetch-github.mjs`.
  Expect it to write a snapshot with MusicBot in it. Commit.

### Task 3: Base layout, switcher bar, home page, print résumé

**Files:** `src/components/{Base,SwitcherBar,PhotoPlaceholder,ProjectList}.astro`, `src/pages/index.astro`, `src/pages/receipt.astro`, `scripts/check-dist.mjs`

- Base: `<head>`, `lang=en`, meta description, an Open Graph title per page, and an
  optional `bar` prop that renders SwitcherBar.
- SwitcherBar: "View Arif as" with Plain plus the shipped views. The current view gets
  `aria-current="page"`.
- Home: the "Also available as" sentence links each shipped view in that view's
  typeface and color (spec mockup A). The rest is spec "Home". The photo is
  PhotoPlaceholder, a visible "Photo coming soon" frame.
- Receipt: the spec's receipt. `@media print` on both `/` and `/receipt` renders the
  receipt layout, with the home page's print CSS hiding the screen layout and showing
  an embedded receipt.
- `check-dist.mjs` asserts:
  - `dist/{index,status/index,api/index,bot/index,line/index,card/index,1999/index,receipt/index}.html`
    exist;
  - `dist/MusicBot` does not exist;
  - `dist/api/experience.json` parses.
- [ ] Implement. Run `npm run build && node scripts/check-dist.mjs` (views from later
  tasks may still be missing at this point). Commit.

### Task 4: Views (status, api, bot, line, card, 1999)

**Files:** one `.astro` page each, plus `src/pages/api/[endpoint].json.ts`.

These follow the spec's "View details" exactly. Points that need care:
- **Status:** the header says "Last push N ago", computed client-side from
  `latestPush.date`. Bars cover 90 days: green for days with commits, grey otherwise.
  Rows are MusicBot, all other repos, Day job (current employer, "Operational", no
  bars) and Sleep schedule (`sleepStatus`). No chess row. Incidents are job changes
  from `work.yaml` plus `stories.incidents`.
- **API:** `getStaticPaths` covers `experience`, `projects`, `status`, `hobbies`,
  `education`, and `experience-all` (which includes early roles). "Try it out" uses
  `fetch` and shows the measured time. POST `/coffee` → 418 and POST `/contact` →
  links are simulated client-side and labelled as simulated.
- **Bot:** the commands are `!help`, `!work`, `!work all`, `!projects`, `!np`,
  `!hobbies`, `!contact` and `!about`. Unknown input gets the help reply. The command
  data is serialized into the page as JSON, and there are command buttons. Text is
  inserted with `textContent` only.
- **Line:** an SVG generated by `layoutLine(stations)`, with stations placed
  horizontally by start date per line. Below 640px the map switches to a vertical
  list. "You are here" goes on `currentRole`. Station details use `<button>`s that
  open a panel.
- **Card:** flips on a button press, with no transition under reduced motion. The
  team badge is the current employer's short name (`profile.teamShort`, "SIG"). The
  back is a seasons table from the software roles, plus a fact from `stories.facts`.
- **1999:** the marquee is a CSS animation that stops under reduced motion. The
  counter shows `daysBetween(profile.siteSince, now)`, labelled "days online since
  2019". The giscus script uses `data-repo`, `data-category="Guestbook"`, and a
  repo/category ID taken from `profile.giscus`. Until those are filled in, it shows
  "Guestbook opens soon".
- [ ] Implement each view and build after each one. Run `check-dist` (all pages).
  Commit per view.

### Task 5: Workflow, strict copy, retire old site

**Files:** `.github/workflows/refresh-and-deploy.yml`, delete `index.html` and `images/`, update `README.md`

- Triggers: push to `master` and `redesign`, schedule `23 10 * * *`, and
  `workflow_dispatch`.
- Job `build`:
  1. checkout, setup-node 24, `npm ci`
  2. fetch (allowed to fail; the step's outcome is reported)
  3. if on `master` and the snapshot changed, commit it as `github-actions[bot]` and
     push
  4. `npm test`, then `npm run build` with `STRICT_COPY` set to `1` on `master`
  5. `check-dist`
  6. upload the Pages artifact
- Job `deploy`: `if: github.ref == 'refs/heads/master'`, environment `github-pages`.
- [ ] Implement. Confirm `STRICT_COPY=1 npm run build` fails, listing the draft paths,
  and the plain build passes. Commit.
- [ ] Push `redesign` and open a draft PR to `master` that lists:
  - the settings Arif must flip (Pages source → GitHub Actions; Discussions,
    Guestbook category and giscus);
  - that all copy is a draft awaiting approval;
  - that merging before the Pages switch would leave the legacy build serving the
    source tree.

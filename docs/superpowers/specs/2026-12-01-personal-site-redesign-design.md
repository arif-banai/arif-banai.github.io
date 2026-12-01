# arif-banai.github.io redesign: design

Date: 2026-12-01
Status: draft, awaiting owner approval
Branch: `redesign` (not pushed; `master` is served live by Pages)

## Intent

The current site is one Bootstrap 3 page last edited November 2019. It calls Arif a
CS student, shows four 2019 CodePath projects (one with a broken image), and omits
everything since: five jobs and JMusicBot, his most-used public project.

Arif wants the site **kept up to date without hand-editing a page**. It should work as
a portfolio a hiring manager can read in one pass, but it is also a page about him for
anyone curious. In his words, visitors should come away knowing he's "just a cool guy
on the internet." He rejected the first round of mockups as too cookie-cutter, so the
personality has to be real and specific to him, not a theme.

## What gets built

One calm, readable **home page** plus **seven playful views** of the same data. Every
view is its own URL, so any one can be shared.

| Route | View | What it is |
|---|---|---|
| `/` | Home | Plain and readable. Name, short intro, the "also available as" sentence, work history, projects, education, about-me bits, contact links. |
| `/status` | Status page | "All systems operational." Component rows with uptime-style bars, plus a "past incidents" list. |
| `/api` | Arif API | Docs for a REST API that returns Arif. An endpoint list on the left; "Try it out" fetches real JSON. |
| `/bot` | Ask the bot | A chat-room UI. Visitors type `!work`, `!projects`, `!np` and so on, and a bot replies with cards. Buttons for people who'd rather click. |
| `/line` | The Arif Line | Career drawn as a subway map across NYC, Boston and Philadelphia. Career, open-source and school lines; "You are here" on the current job. |
| `/card` | Trading card | A collectible card with a foil edge. Front: photo, name, position, team. It flips to a back with "career stats" by season and a "Did you know?" fact. |
| `/1999` | 1999 homepage | Marquee, "under construction since 2019" (true), a guestbook people sign with GitHub, a retro counter. |
| `/receipt` | Receipt | Résumé as a printed receipt, with totals computed from the data. Also the print stylesheet (see below). |

The mockups from the brainstorm are in `.superpowers/brainstorm/` (gitignored):
`directions-v2.html` has the status page, `directions-v3.html` the API, bot, line and
card, `directions-v4.html` the 1999 page and receipt, and `home-nav.html` the
navigation. They set direction, not final art.

### Navigation (decided)

- **Home** uses the "Also available as" hero sentence. It lists the seven views as
  inline links, each set in that view's own typeface and color (mockup A in
  `home-nav.html`). Home has a small ordinary nav for Work, Projects and Contact, and
  no switcher bar.
- **Every fun view** has the pinned "View Arif as" switcher bar (mockup B): Plain,
  Status, API, Chat bot, Subway map, Trading card, 1999, Receipt, with the current one
  highlighted. Plain goes to `/`. The bar is the one element that looks the same on
  every view.
- A view is not listed in the hero sentence or the bar until it ships (see delivery
  order).

### Print

Printing the home page or `/receipt` produces a clean one-page résumé styled as the
receipt. Other views can print however they fall; that isn't a requirement.

## Goals

- Current, accurate information: role, work history, projects.
- GitHub-derived content (repos, stars, releases, recent activity) refreshes itself
  daily with no human step.
- A hiring manager finds plain work history and projects within one click (it's on `/`).
- Each fun view is specific to Arif: backend engineer, MusicBot maintainer, chess,
  swimming, coins. None is a generic theme.
- Adding a new view later is cheap, because views share one data layer.

## Non-goals

- These ideas were considered and cut by Arif during the brainstorm: annotated chess
  game, coin cabinet, laptop lid of stickers, year-in-review story, RPG character sheet.
- The early design directions (now playing, changelog, big name with tabs) were
  rejected as too templated.
- No server or backend. GitHub Pages is static.
- No pulling from LinkedIn. It has no public profile feed and blocks automated reads.
  Work history is a hand-maintained data file.
- No CMS or admin UI.
- No analytics or tracking.

## Anti-goals (failure even if it "works")

- **A number or fact on the page that isn't real.** The mockups have placeholders,
  such as "1,204 commits", a chess rating, "last deploy 2 hours ago", a visitor count
  and fake guestbook entries. Every figure in the build must come from a named source
  below, or be cut or relabelled. Joke rows are fine as long as the data under the
  joke is real.
- **Implying GitHub activity is day-job work.** Public GitHub activity is open source
  and personal work. It must never be drawn as the employer's "uptime."
- **The site silently going stale.** Scheduled workflows in public repos are disabled
  after about 60 days with no repository activity (GitHub docs; verify the current
  rule at build time). This repo sat untouched for seven years, so the design must
  include a keepalive (see Data pipeline).
- **Breaking `/MusicBot`.** The MusicBot docs site is a separate repo published at
  `arif-banai.github.io/MusicBot`. This site must never create a `/MusicBot` route or
  folder.
- **A recruiter's first impression being a joke.** `/` is always the plain home page.
  No random landing.

## Constraints

- Hosting: GitHub Pages, user site, repo `arif-banai/arif-banai.github.io`. Pages is
  currently `build_type: legacy`, serving `master` at `/`. Switching to Actions-based
  deployment is a settings change on a live site and needs Arif's explicit yes before
  it's done.
- Node 24 / npm 11 are available locally.
- Quality floor on every view: responsive down to mobile, visible keyboard focus,
  `prefers-reduced-motion` respected (marquee, card flip, any reveal), readable
  contrast. The 1999 page may look garish, but its text must stay readable.
- Commits use the owner's normal identity, with no AI attribution lines.

## Approaches considered

1. **Astro static site with a scheduled rebuild (chosen).** A daily GitHub Action
   fetches GitHub data, builds all routes and deploys to Pages. Each view's styles are
   scoped to that view, which matters because eight very different looks must not
   bleed into each other. Shared pieces (switcher bar, data) are written once.
   Visitors get finished HTML with no API calls. Cost: a Node build step.
2. **Plain HTML/CSS/JS with a data-refresh Action.** No framework. The switcher bar,
   page head and work-history markup would be duplicated across eight pages and drift,
   and views render a beat late while the JSON loads.
3. **Jekyll (GitHub Pages' built-in generator).** It still needs a custom Action for
   scheduled data, so it loses its "zero setup" edge. It's dated and Ruby-based.
4. *Ruled out:* calling the GitHub API live from each visitor's browser. The
   unauthenticated limit is 60 requests an hour per visitor, so a popular post would
   break the site.

Arif picked option 1.

## Data

### Sources

| Data | Source | Refresh |
|---|---|---|
| Work history (company, title, start/end, city, employment type, optional one-line description) | `src/data/work.yaml`, seeded from LinkedIn on 2026-12-01 | By hand when it changes |
| Education, languages spoken, hobbies, short bio, contact links | `src/data/profile.yaml` | By hand |
| Hand-written stories ("past incidents", "Did you know?" facts, bot replies) | `src/data/stories.yaml` | By hand |
| Public repos: name, description, stars, language, pushed date, fork flag, URL | GitHub REST API | Daily |
| Releases for featured repos (tag, date, URL) | GitHub REST API | Daily |
| Recent public activity: latest push (repo, commit message, timestamp) and daily activity for about the last 90 days | GitHub GraphQL `contributionsCollection` (works with the Action's `GITHUB_TOKEN`) or the public events API; builder's choice | Daily |

Seed `work.yaml` (from LinkedIn Experience, read 2026-12-01). Titles and dates only;
see open questions about descriptions:

| Company | Title | Dates | Location |
|---|---|---|---|
| Susquehanna International Group | Software Engineer | May 2026 to present | Bala Cynwyd, PA (on-site) |
| DraftKings | Software Engineer | Nov 2023 to Oct 2025 | Boston, MA (remote) |
| Lendbuzz | Backend Engineer | Aug 2022 to Nov 2023 | Boston, MA (hybrid) |
| Infosys | Software Developer | Aug 2021 to Jul 2022 | United States |
| Revature | Software Associate | Apr 2021 to Aug 2021 | (not listed) |
| CUNY Tech Prep | Student Developer (apprenticeship) | May 2019 to Apr 2020 | New York City |
| Subway | Manager | Jun 2013 to Jun 2018 | Pawtucket, RI |
| University of Rhode Island | Information Security Intern | Feb 2015 to Jun 2015 | Kingston, RI |

Education: Queens College, BS Computer Science, 2016 to 2019 (Alpha Epsilon Pi).
Bishop Hendricken High School, 2011 to 2015. Languages: English and Russian (both
native or bilingual). Certification: Triplebyte certified Generalist Software Engineer
(Oct 2019). Earlier projects from LinkedIn: TruWalks (2019 to 2020, React, Express,
MySQL), vShop (2015 to 2018).

Featured projects (an ordered list in `profile.yaml`; stats are live): MusicBot first.
Other public non-fork repos are listed below it, sorted by stars, then most recently
pushed. Forks are hidden unless listed as featured.

### Pipeline

- `scripts/fetch-github.mjs` calls the GitHub APIs and writes `src/data/github.json`.
  The build reads only that file, never the network.
- **Fallback:** if the fetch fails or returns obviously broken data (empty repo list,
  for example), the script exits non-zero without overwriting `github.json`. The build
  then uses the last good snapshot and the workflow flags the failure. The site never
  deploys empty.
- **Workflow `refresh-and-deploy`:** runs on push to `master`, daily on a schedule,
  and on manual dispatch. Steps: fetch, commit `github.json` if it changed, build,
  deploy with `actions/deploy-pages`.
- **Keepalive:** the snapshot commit counts as repo activity. To survive a quiet spell
  with no GitHub changes, `github.json` carries a `lastChecked` date that is rewritten
  (and committed) at least once every 30 days. That keeps the schedule alive.
- Generated JSON for `/api` is produced at build time under `/api/*.json` from the
  same data.

## View details

What follows is the decided behaviour plus where each displayed figure comes from.
Palette, type and final layout for each view are left to the builder's design pass.

**Home `/`**
- Name, a one-to-two-sentence intro (current title and employer from `work.yaml`,
  plus MusicBot), the "Also available as" sentence, and a photo (see open questions).
- Work: all software roles from `work.yaml`.
- Projects: featured plus the top repos, with live stars and "updated" dates.
- Education, about-me (hobbies, languages), contact.
- Contact is GitHub and LinkedIn. No email address is published (builder's call;
  Arif can add one).

**Status `/status`**
- Header: "All systems operational." The meta line uses the real time of the latest
  public push ("Last push 3 hours ago"), computed client-side from the snapshot
  timestamp. It must not say "deploy" unless it means deploys.
- Rows:
  - **Open source: MusicBot.** Operational. Bars show its real daily activity over the
    window: active day = green, no activity = neutral grey. Grey means no activity,
    not an outage. The note shows the latest release and stars.
  - **Open source: everything else.** Same, across other public repos.
  - **Day job.** One row naming the current employer, status "Operational", with no
    bars, because there's no data and none is implied.
  - **Sleep schedule.** The joke row. It goes red ("Major outage") when the latest
    public push landed between 1 and 5 AM Eastern, and green otherwise. It shows that
    real push time.
  - **Chess.** Only if Arif has a public Lichess or Chess.com account (open question).
    Otherwise the row is cut. There is no invented rating.
- Past incidents: job changes generated from `work.yaml` ("Scheduled maintenance:
  moved to Susquehanna. Completed May 2026."), plus hand-written stories from
  `stories.yaml`. The first story is the JMusicBot revival, as told in Arif's LinkedIn
  post: it broke, he forked it and updated dependencies, and users reached out within
  24 hours.

**API `/api`**
- GET endpoints: `/experience`, `/projects`, `/status`, `/hobbies`, `/education`.
  "Try it out" fetches the real generated `/api/*.json` file and shows status, size
  and the body. The response time shown is measured, not invented.
- POST endpoints are simulated in the browser and labelled as such in the docs:
  - `/coffee` returns `418 I'm a teapot`.
  - `/contact` returns the contact links.
- Query niceties (such as `?include=early` for early jobs) are optional.

**Bot `/bot`**
- A command parser runs entirely in the browser over the build-time data.
- Commands: `!help`, `!work` (`!work all` adds early roles), `!projects`, `!np`
  (latest public push shown as a now-playing card), `!hobbies`, `!contact`, `!about`.
  Unknown input gets a short help reply.
- A row of command buttons sits under the input.
- No AI and no server. The channel sidebar is decorative or jumps between commands.
- Generic chat styling. It must not imitate Discord's branding.

**Line `/line`**
- An SVG subway map generated from data, not hand-drawn:
  - Career line: software roles in order.
  - School line: high school, Queens College, CUNY Tech Prep.
  - Open-source line: vShop, EasyPool, MusicBot, and other featured projects.
  - City labels (NYC, Boston, Philadelphia) come from `work.yaml` locations.
- The current job is the terminal station, marked "You are here."
- Clicking or tapping a station shows its details.
- A new entry in `work.yaml` adds a station with no hand layout. The layout algorithm
  is the builder's call; it must stay legible on mobile, for example by switching to a
  vertical line.

**Card `/card`**
- Front: photo, name, "Backend Engineer", city, and a team badge for the current
  employer (text only, no company logos).
- The flip is user-triggered and respects reduced motion.
- Back: a "career stats" table by season from `work.yaml`, plus a "Did you know?" fact
  from `stories.yaml`, which can rotate.
- The foil edge is decorative CSS.

**1999 `/1999`**
- A marquee (static under reduced motion).
- "Under construction since 2019", which is true: the previous site's last commit was
  2019-11-14.
- An about-me text box with the real bio, in a lowercase 1999 voice.
- **Guestbook:** giscus, backed by GitHub Discussions on this repo. Visitors sign with
  their GitHub account. It ships with zero entries; none are seeded.
- **Counter:** there's no static source for a visitor count, so the counter shows a
  real number in the counter style, honestly labelled, for example "days online since
  2019". No fake visitor count.
- Links: GitHub, LinkedIn, and a "webring" link that goes to the next view in the
  switcher order.

**Receipt `/receipt`**
- Header: name, "Backend Engineering, Philadelphia PA", and "Open 24/7 (see commit
  times)".
- Line items: software roles with dates, then featured projects with live stars.
- "TOTAL EXPERIENCE" is computed from software roles from Infosys onward. Builder's
  call: full-time software roles only, excluding the apprenticeship and early jobs.
  It's rounded down to whole years.
- Hobbies are listed as "FREE".
- A barcode, and "Thank you for visiting".
- The print stylesheet for `/` and `/receipt` renders this as a one-page résumé.

## Delivery order

The live site is never half-replaced:

1. **Foundation.** Astro scaffold, data files, fetch script with fallback, workflow,
   home page, switcher-bar component (with no views listed yet). Build and verify
   locally.
2. **Cutover.** With Arif's yes: switch Pages to GitHub Actions, merge `redesign` to
   `master`, and confirm `/` is live and `/MusicBot` still works.
3. **Views, one at a time**, each added to the hero sentence and the bar when it
   ships, in this order: Status, Receipt (with print), API, Bot, Card, Line, 1999 (it
   needs Discussions and giscus set up, with Arif's yes).

## Settings changes that need Arif's explicit yes

- Switch Pages source from "Deploy from branch (master /)" to "GitHub Actions".
- Enable Discussions on this repo, create a Guestbook category, and install the giscus
  GitHub App on the repo.
- Pushing the `redesign` branch. The repo is public, so a pushed branch is visible.

## Left to the builder

- Palette, typography and final layout of each view (a frontend-design pass per view,
  with mockups as direction).
- Astro project structure, component split, and how scoped styles are organised.
- Font loading (self-host or Google Fonts).
- The subway map layout algorithm.
- Exact wording of joke copy, within the rule that the data under a joke is real.
- How the old `images/headshot.jpg` and `index.html` are retired.

## Decisions from review (Arif, 2026-12-01)

- **Personal writing:** the builder drafts all hand-written content (bio, one-line
  job descriptions, past-incident stories, "Did you know?" facts, bot replies, the
  1999 about-me) from real sources only: LinkedIn, GitHub, and Arif's JMusicBot post.
  Arif approves or edits each piece. **A view does not ship until its writing is
  approved.** Unapproved text lives in the data files marked `draft: true`, and the
  build fails if a shipped view renders a draft.
- **Photo:** none for now. Home and the card front show a deliberate placeholder that
  clearly says a photo is coming (for example "photo coming soon"), not a stock image
  and not the 2019 headshot. Swapping in a real photo later is a one-file change
  (`profile.yaml` → `photo`). `images/headshot.jpg` is retired with the old site.
- **Employer in joke views:** yes. Susquehanna / SIG appears on the card's team badge
  and in the status page's "Day job" row.
- **Shipping:** push `redesign` early so the refresh-and-deploy workflow can be tested
  before go-live. Use a dry-run mode that builds without deploying; deploying from a
  non-`master` branch is blocked by the Pages environment's branch rule. Cutover and
  then each new view reach `master` as a pull request that Arif reviews and merges.
- **Chess row:** cut unless Arif names a public Lichess or Chess.com account. If he
  does, the rating is fetched in the same daily job.

## Builder's calls made during review (check these)

- **Which roles show where.** `work.yaml` gets a `kind` field: `software`,
  `apprenticeship` or `early`.
  - `software` roles appear on Home, the career line, the receipt, the card and
    `!work`: SIG, DraftKings, Lendbuzz, Infosys, Revature.
  - CUNY Tech Prep is `apprenticeship`. It appears under Education on Home and on the
    school line only, never twice.
  - Subway and the URI internship are `early`. They appear only via `!work all` and
    `/api/experience?include=early`.
  - Receipt "TOTAL EXPERIENCE" counts `software` roles, rounded down.
- **Featured projects.** In order: MusicBot, EasyPool, vShop (repo `vShop3.0`).
  TruWalks has no public repo, so `profile.yaml` allows hand-listed projects with no
  live stats, and every view must render both kinds. The 2019 CodePath apps
  (SimpleTweet, Flickstr, InstagramClone, SimpleTodo) aren't featured; they only
  appear in the full repo list.
- **Bot commit identity:** the snapshot commits are made as `github-actions[bot]`.

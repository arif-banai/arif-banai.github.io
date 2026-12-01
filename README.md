# arif-banai.github.io

Arif Banai's personal site: a plain home page, plus the same information as a status page,
an API, a chat bot, a subway map, a trading card, a 1999 homepage and a receipt.

Built with [Astro](https://astro.build). A daily GitHub Action refreshes the GitHub data,
rebuilds, and deploys to GitHub Pages.

## Updating it

| To change | Edit |
|---|---|
| Jobs (new job, end date) | `src/data/work.yaml` |
| Bio, links, education, hobbies, featured projects, photo | `src/data/profile.yaml` |
| Status-page stories, "Did you know?" facts, bot lines | `src/data/stories.yaml` |
| Which views are live | `src/lib/views.ts` (`shipped`) |

GitHub stats (stars, releases, latest push, activity) come from `src/data/github.json`,
which the workflow refreshes. Don't edit it by hand.

Hand-written copy is marked `draft: true` until it's approved. Builds on `master` run with
`STRICT_COPY=1` and fail if any page renders draft copy.

## Local development

```sh
npm ci
GH_TOKEN=$(gh auth token) npm run fetch   # optional: refresh github.json
npm run dev                               # http://localhost:4321
npm test
npm run build && npm run check-dist
```

`/MusicBot` is a separate site (the MusicBot docs). Never add a `MusicBot` page or folder here.

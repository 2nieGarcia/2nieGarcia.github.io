# Portfolio Architecture

Owner: Antonio B. Garcia Jr. ([@2nieGarcia](https://github.com/2nieGarcia))
Last updated: 2026-12-17

## Goal

A static developer portfolio that updates itself from GitHub. There is no backend, database, CMS, or login. Visitors only load prebuilt static files. GitHub is the only content source.

## Overview

```mermaid
flowchart LR
  R[Public repos<br/>topic: portfolio] -->|GraphQL, 1 query| B
  T[Triggers:<br/>push to main<br/>cron every 6h<br/>manual dispatch] --> B
  B[GitHub Actions<br/>Astro build] -->|static artifact| P[GitHub Pages<br/>2nieGarcia.github.io]
  V[Visitors] --> P
```

At build time, Astro fetches project data from the GitHub GraphQL API and renders static HTML. GitHub Pages serves the result. The build output is the cache: visitors never trigger an API call.

## Content convention (per project repo)

| Item | Required | Purpose |
|---|---|---|
| Topic `portfolio` | Yes | Opt-in flag. Only repos with this topic appear. |
| `docs/summary.md` | Recommended | Frontmatter (`title`, `tagline`, `area`, `stack`, `note`, `order`, `demo`) and a Markdown body. If it is missing, the site uses the repo description and the README's opening paragraphs. |
| `docs/screenshots/*` | No | Images shown on the project page, sorted by filename (`01-…`, `02-…`). The first one is the cover on the home page. Only image files are used (`png`, `jpg`, `jpeg`, `webp`, `gif`, `avif`). Other files in the folder are ignored. |
| Repo website field | No | Used as the live demo link if `demo` is not set in frontmatter. |

`area` is one of `ml`, `gamedev`, `re`, `quant`, `math`, `leadership`, `career`, `web`, `hardware`. `note` is one real highlight shown in the accent color (for example "Built in 24 hours, 4-person team").

Content that does not live in a repo (leadership, experience, interests) is written in the first person in `src/content/about/*.md`, with the same `area` field. Gallery photos live in `src/assets/gallery/`; the file name is the caption, and the section is hidden while the folder is empty.

Adding the topic is the only step that is required to publish a repo. Removing the topic, or making the repo private, removes it at the next build.

## Data fetch

One GraphQL query per build. Verified on 2026-10-23 against @2nieGarcia: it costs 1 rate-limit point and returns all 26 public repos.

```graphql
query($login: String!) {
  user(login: $login) {
    repositories(privacy: PUBLIC, isFork: false, first: 100, orderBy: {field: PUSHED_AT, direction: DESC}) {
      nodes {
        name url homepageUrl description pushedAt openGraphImageUrl
        repositoryTopics(first: 20) { nodes { topic { name } } }
        summary: object(expression: "HEAD:docs/summary.md") { ... on Blob { text } }
        shots: object(expression: "HEAD:docs/screenshots") { ... on Tree { entries { name } } }
      }
    }
  }
}
```

- The query uses `user.repositories`, not `search`, because the search index can lag behind new repos and topic changes.
- The topic filter runs in the loader, not in the query.
- `first: 100` with no pagination is a deliberate shortcut. Add pagination if the account passes 100 public repos.
- Screenshot URLs: `https://raw.githubusercontent.com/2nieGarcia/<repo>/HEAD/docs/screenshots/<name>`.

## Build

- **Framework:** Astro 7, static output.
- **Data loading:** a custom build-time loader in `src/content.config.ts`. It replaces a separate fetch script and generated files. The loader:
  1. runs the query above with `GH_TOKEN`;
  2. keeps the repos that have the `portfolio` topic;
  3. parses the `docs/summary.md` frontmatter and renders its body;
  4. stores one entry per repo in a `projects` collection.

  `z` is imported from `astro/zod`.
- **Images:** screenshots stay on `raw.githubusercontent.com`. Astro optimizes them at build time through `image.domains: ['raw.githubusercontent.com']` in `astro.config.mjs` and `<Image inferSize>`. The built site serves the optimized copies, not hotlinks. A repo without screenshots gets a page without a cover.
- **Pages:**
  - `/` (`src/pages/index.astro`): all text as HTML, from `src/site/facts.js`. `src/site/main.js` lays it over one canvas.
  - `/projects/[slug]`, `/bio`, `/resume`: ordinary scrolling pages that share `src/layouts/Page.astro`.
- **Look:** Onest and JetBrains Mono, self-hosted. The home page colors are `STEEL` in `src/site/main.js`; the other pages use `src/styles/page.css`.
- **Local development:** `GH_TOKEN=$(gh auth token) npm run dev`. To preview repos before they have the topic: `FEATURE_REPOS="Nura=ml,JuryBee=ml"`.

## Home page

One gesture moves one step: me, the list of fields, two steps per field, then the contact page. On a phone the first of the two, the title, is only passed on the way, so one swipe is one field. Projects open on top of their field. `/#ml`, `/#soft`, `/#ctf` and `/#games` open a field directly.

A field listed in `SOON` in `facts.js` keeps its page but says "Coming soon" instead of listing projects.

| File in `src/site/` | What it does |
|---|---|
| `main.js` | Layout, the route through the steps, and what is drawn on each |
| `curtain.js`, `ascii.js`, `lettering.js`, `grain.js` | The opening, the portrait in characters, my name, the sand grain |
| `ways.js` | The list of fields: a drawer of folders, each with its own field printed on it faintly: patients, code, a hex dump, letters |
| `show.js` | The pictures and clips of an opened project (`public/media`), loaded when the project or its neighbour is opened. With a finger, sideways changes the project and up or down changes the field (`kit.js`) |
| `scenes.js`, `heap.js`, `three.js` | The 3D. Loaded behind the curtain, whose counter stops at 90 until they have arrived and every page has been drawn once (`prepare()` in `main.js`) |
| `vault.js` | The capture the flag sheet of characters. The flag drawn on it is bait |
| `../flag.ts`, `../pages/flag/[key].astro` | The real flag, written into the page source as a comment, and the hidden page it opens. The chat hashes what is typed, and the hash is the address. Any other flag gets a different prize |
| `kit.js` | Gestures, springs, project pictures |
| `data/` | Generated: letter outlines and the portrait photo. Do not edit by hand |

- Returning visitors, within one browser session, get a shorter opening.
- With reduced motion, steps change without animation.
- `<html class="plain">` is the default in the markup and shows the text as a normal page. The script in the head removes it. It comes back when WebGL is missing, a file fails to load, or nothing has started after 12 seconds.
- A field shows as many projects as fit the window. The rest wait behind a "Show more" button (`deals()` in `main.js`), so the list in `facts.js` can keep growing.
- `npm run check:home` tests all of this against the built site.

## The chat

The last step of the home page has a chat that answers questions about me. It is a small language model that runs in the visitor's browser: no server, no API key, and no question leaves the page.

| File | What it does |
|---|---|
| `model/talk.txt` | Every answer, word for word, and the questions that lead to it |
| `model/checks.txt` | Questions the model never sees in training |
| `model/train.py` | Trains the model and writes `src/chat/model.json` and `src/chat/model.bin` |
| `src/chat/model.js` | The same model in plain JavaScript: tokenizer, three transformer layers, decoding |
| `src/chat/worker.js` | Runs it on its own thread |
| `src/site/chat.js` | The chat itself. It starts the worker when someone first uses the input |

- It starts from `paraphrase-MiniLM-L3-v2` (Apache 2.0), which already knows English. Training turns it into a model that reads the question in both directions and writes the answer one token at a time.
- While writing, it may only choose tokens that continue one of the answers in `talk.txt`. It can pick the wrong answer, but it cannot say something that is not in the file.
- The product of its probabilities at every fork is how sure it is. Below `floor` it says that it has no answer.
- The topic of the last answer goes in front of the next question, so "what was your part?" works after a question about a project.
- `npm run check:chat` scores it with the JavaScript the browser runs, and fails when `talk.txt` changed without training again.

## Update triggers

| Trigger | When | Latency |
|---|---|---|
| `push` to `main` | Site code changes | About 1 min |
| `schedule` (`0 */6 * * *`) | Picks up changes in project repos | Up to 6 h |
| `workflow_dispatch` | Manual run: `gh workflow run deploy.yml` | About 1 min |

Every run rebuilds and redeploys. A build takes about 1 minute and Actions minutes are free for public repos, so the workflow does not check for changes before it deploys.

**Inactivity rule:** GitHub disables scheduled workflows in a public repo after 60 days without repository activity. Scheduled runs re-enable the workflow through the API (`gh workflow enable`), using the same method as `liskin/gh-workflow-keepalive`.

## Workflow

`.github/workflows/deploy.yml`, based on the official Astro GitHub Pages workflow:

```yaml
name: Deploy
on:
  push:
    branches: [main]
  schedule:
    - cron: '0 */6 * * *'
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write
  actions: write # keepalive: re-enable this workflow

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: withastro/action@v6
        env:
          GH_TOKEN: ${{ secrets.PORTFOLIO_TOKEN || secrets.GITHUB_TOKEN }}
      - if: github.event_name == 'schedule'
        run: gh workflow enable deploy.yml --repo ${{ github.repository }}
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

## Hosting

- **Repo:** `2nieGarcia.github.io`, served at `https://2nieGarcia.github.io`. A user site needs no `base` path. The existing `2nieGarcia` profile README repo is a separate repo and stays unchanged.
- **Pages source:** Settings → Pages → Source: **GitHub Actions**.
- **Custom domain (optional):** add `public/CNAME` and set `site` to the domain.

## Authentication

- **Default token:** the workflow's built-in `GITHUB_TOKEN`. GitHub's docs do not say whether it can read another repo's public data through GraphQL.
- **Fallback:** if the first build fails with a permission error, create a fine-grained PAT. Set resource owner `2nieGarcia`, repository access "Public repositories", and no extra permissions. Save it as the repo secret `PORTFOLIO_TOKEN`. The workflow prefers it automatically.
- **Keepalive step:** always uses `GITHUB_TOKEN`, because a read-only PAT cannot enable workflows.

## Failure modes

| Failure | Result |
|---|---|
| GitHub API down or rate-limited | The build fails. The last good deploy stays live. |
| Malformed `summary.md` frontmatter | The loader logs a warning and skips that repo. The build continues. |
| Screenshot deleted or renamed | It is gone from the site at the next build. Nothing hotlinks to it. |
| Scheduled workflow auto-disabled | Prevented by the keepalive step. If it happens anyway, re-enable it in the Actions tab. |

## Rejected alternatives

| Option | Reason |
|---|---|
| Scraping GitHub HTML | Unstable markup, against GitHub's terms, and it provides nothing the API lacks. |
| `repository_dispatch` from each project repo | Needs a PAT secret and a workflow in every repo, and new repos get forgotten. Breaks zero-maintenance. |
| GitHub App webhook to a serverless function | Real-time updates are not worth an app, a function, and secrets for a portfolio. |
| Vercel | Adds a second vendor for no gain. |
| Committing a fetched data snapshot | Commit churn. A failed build already keeps the last deploy live. |
| GitHub `search` API | The index lags behind topic changes and new repos. |
| Runtime fetching, ISR, or KV cache | Adds runtime code and limits that a static build avoids. |

## Current state (2026-10-23)

- 26 public, non-fork repos. None has the `portfolio` topic or a `docs/summary.md` yet.
- `Nura` and `AI-Powered-Lead-Generation` already have `docs/screenshots/`. Their folders include diagrams and a `README.md`, which the image-extension filter handles.
- To launch, add the topic to the repos to feature and add a `docs/summary.md` where the description is not enough.

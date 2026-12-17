# Portfolio

Personal portfolio of Antonio B. Garcia Jr., live at [2nieGarcia.github.io](https://2nieGarcia.github.io).

The site has no backend and no CMS. Every build pulls my public GitHub repos tagged `portfolio`, and turns their `docs/summary.md` and `docs/screenshots/` into project pages. It redeploys on every push and every 6 hours.

The home page is plain HTML laid over one canvas. My portrait is drawn in characters, and every field has its own drawing: a point cloud, an app taken apart, a folder with a flag in it, a heap of letters you can throw. Without WebGL or scripts, the same text reads as a normal page.

The last page has a chat: a small language model, trained on questions about me, that runs in the browser.

Stack: Astro 7, Canvas 2D, three.js, cannon-es, GitHub Actions, GitHub Pages.

## Featuring a project

In the project's repo:

1. Add the `portfolio` topic.
2. Add `docs/summary.md`:

   ```markdown
   ---
   title: Nura — Filipino Healthcare Access Navigator
   tagline: One sentence, under 140 characters.
   area: ml            # ml | hardware | web | gamedev | re | quant | math | leadership | career | life
   stack: [FastAPI, React, Vertex AI, pgvector]
   note: Built in 24 hours, 4-person team   # one real highlight
   order: 1            # lower comes first
   demo: https://example.com                # optional
   ---

   A few short paragraphs: the problem, what I built, my role, and the result.
   ```

3. Optionally add images to `docs/screenshots/` (`01-cover.png`, `02-…`). The first one is the cover.

The next build gives it a page at `/projects/<repo>/`. Remove the topic to take it down.

The home page has its own short list. To show a project there, add an entry to `P` in `src/site/facts.js`. Its `shots` are pictures or short clips (16:10) in `public/media`; a clip needs a `.webp` of the same name as its first picture. Then, if you want more than a pattern made from its name, a picture with the same `id` in `src/site/pics.js`. Any number of projects per field fits. It links to the project page by itself when the repo has the topic.

## Other content

- Home page text: `src/site/facts.js`
- My story: `src/content/about/philosophy.md`
- Résumé and CV: `public/resume.pdf` and `public/cv.pdf`
- What the chat can say: `model/talk.txt`, then train it again ([model/README.md](model/README.md))

## Local development

```sh
npm install
GH_TOKEN=$(gh auth token) npm run dev
```

PowerShell: `$env:GH_TOKEN = gh auth token; npm run dev`

To preview repos before they have the topic: `FEATURE_REPOS="Nura=ml,JuryBee=ml"`.

`npx astro check` type-checks the project. `npm run build`, `npm run preview` and then `npm run check:home` walk through the home page in Chrome (`npm run check:home firefox` for Firefox). `npm run check:chat` asks the chat every question in `model/checks.txt`.

## Deploy

GitHub Actions (`.github/workflows/deploy.yml`) builds and deploys to GitHub Pages. In the repo settings, set **Pages → Source** to **GitHub Actions**. If the build can't read other repos with the default token, add a fine-grained read-only token as the `PORTFOLIO_TOKEN` secret.

More detail: [ARCHITECTURE.md](ARCHITECTURE.md).

# Reelwalk

**A walkable movie recommender built with Python, scikit-learn and JavaScript.**

Explore a pixel-art cinema square, walk into a genre theatre and choose a film. Reelwalk finds similar movies using their plots, keywords, cast, directors and genres. Each pick leads to another set of recommendations, so you can follow a trail from one movie to the next.

[**Launch Reelwalk**](https://reelwalk.vercel.app) · [Notebook](ml/reelwalk.ipynb) · [Architecture](docs/architecture.md) · [Evaluation](docs/evaluation.md) · [Run locally](#run-locally)

![Reelwalk's central square with five theatres and a controllable character](docs/screenshots/square.jpg)

## Try a recommendation

Press **/** and search for **Interstellar**. Open the movie and choose a title under **More like this**. Bookmark it, reload the page, then open your watchlist. Try a genre filter to see how browsing differs from similarity ranking.

| Genre browsing | Similar movies |
| --- | --- |
| ![Horror catalogue with genre filter, sort and movie search](docs/screenshots/horror.jpg) | ![Interstellar synopsis, watchlist and five movie recommendations](docs/screenshots/similar.jpg) |

| Control | Action |
| --- | --- |
| WASD, arrow keys or a tap | Move across the square |
| E near an entrance, or select a building | Enter a theatre |
| M or / | Open the map or search |
| ? or Escape | Show controls or close a panel |

The central cinema includes all 20 genres. Four themed entrances lead directly to sci-fi, horror, romance and comedy. The character editor, watchlist and favourites use local browser storage. There is no sign-in or cross-device sync.

## How it works

1. **Prepare the tags.** Combine each overview with genres, keywords, the first three cast members and the first director. Normalize names, lowercase the text and apply Porter stemming.
2. **Rank the neighbours.** CountVectorizer produces 5,000 word-count features. Cosine similarity ranks each movie against the catalogue. A stable sort preserves source order when scores tie.
3. **Export once.** The notebook's ranking is precomputed. Only the catalogue and five row references per movie go to the browser. The browser needs neither a Python service nor a serialized model.
4. **Explore locally.** Selecting a movie resolves those references in order. The interface suppresses duplicate IDs and self-links. Search, sorting and bookmarks do not change the model.

The original title join produces 4,806 rows for 4,800 unique TMDB IDs. Identical titles can pair with the wrong credits. The release retains this behavior for reproducibility. Eleven of the 4,800 browse entries show fewer than five distinct picks. [Read the data flow and limitations](docs/architecture.md).

## Recommendation quality

Across 4,772 films with genre labels, the release returned an average of **4.48 out of five** slots sharing a genre with the selected movie. Genres are also model inputs, so a second experiment removed genre tags and rebuilt the vocabulary.

| Ranking | Genre precision@5 | Genre nDCG@5 | Catalogue coverage |
| --- | ---: | ---: | ---: |
| Random, seed 42 | 50.32% | 0.503 | 99.44% |
| Most popular | 51.82% | 0.528 | 0.13% |
| Content without genre tags | 69.61% | 0.704 | 87.85% |
| **Reelwalk** | **89.67%** | **0.900** | **83.65%** |

The genre-blind run outperformed popularity by **17.78 percentage points**. These metrics measure genre overlap and catalogue reach. Measuring viewer satisfaction would require separate relevance judgements or user feedback. [Evaluation protocol](docs/evaluation.md) · [Raw results](docs/metrics.json)

## Run locally

Download the [repository ZIP](https://github.com/anshrao714/Reelwalk/archive/refs/heads/main.zip), extract it and open `site/index.html`. Alternatively, run a local server from a clone.

```bash
git clone https://github.com/anshrao714/Reelwalk.git
cd Reelwalk
python -m http.server 8000 --bind 127.0.0.1 --directory site
```

Open [localhost:8000](http://127.0.0.1:8000). The included catalogue, artwork and fonts let the app run offline. Trailer search opens YouTube in a new tab.

## Reproduce the ML results

Use Python 3.12 and follow the [dataset instructions](data/README.md). Place both TMDB CSVs in `data/`. Create an environment with `python -m venv .venv` and activate it before running these commands.

```bash
python -m pip install -r ml/requirements.txt
python ml/recommender.py --check
python ml/evaluate.py
```

The check compares the rebuilt export against every shipped row without writing files. Evaluation updates `docs/metrics.json`. Run `python ml/recommender.py` without the check flag only when you intend to replace `site/catalogue.js`. The [notebook](ml/reelwalk.ipynb) shows the feature construction and original recommendation function step by step.

## Tests and deployment

- `node tests/check.mjs` checks the site assets, script syntax, DOM IDs and recommendation references with Node.js 22 or later.
- The browser tests exercise search, recommendation navigation, watchlist persistence, the map and the avatar at 1440 × 900 and 390 × 844. Run the following from the repository root.

```bash
python -m pip install playwright
python -m playwright install chromium
python tests/browser.py
```

Add `--screenshots` to refresh the README images. Pass `--url` with a deployment address to test a hosted build.

[Vercel configuration](vercel.json) uses the repository root, runs the Node check and serves only `site/`. To deploy a fork, import the repository in Vercel with the **Other** framework preset and select `main` as the production branch. With Git integration enabled, pushes to `main` deploy production and other branches get preview builds. No API keys or environment variables are required.

## Credits

- Movie metadata from the [TMDB 5000 Movie Dataset](https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata). This project uses TMDB data and is not endorsed or certified by TMDB.
- Original pixel-art environments and genre illustrations. The movie cards use genre artwork in place of official posters.
- Jersey 10 and DM Sans fonts, plus Lucide icons. [License notices](site/licenses.txt)

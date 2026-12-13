# From notebook to browser

```mermaid
flowchart TD
  A["TMDB movies CSV"] --> C["Merge titles and drop incomplete rows"]
  B["TMDB credits CSV"] --> C
  C --> D["Build and stem movie tags"]
  D --> E["CountVectorizer · 5,000 terms"]
  E --> F["Cosine similarity and stable ranking"]
  F --> G["Export five row references per movie"]
  A --> H["Year, runtime, votes and popularity"]
  H --> I["Browser catalogue"]
  G --> I
  I --> J["Search, genre filters and movie details"]
  J --> K["Resolve similar titles by row"]
  J --> L["Browser-local watchlist and favourites"]
```

## Offline computation

1. The [notebook](../ml/reelwalk.ipynb) walks through the original experiment. [recommender.py](../ml/recommender.py) packages the same steps for repeatable builds.
2. Join movies and credits on title. The merge produces 4,809 rows. Drop three incomplete overviews and reset the index so DataFrame positions match similarity rows. Multiword tags lose internal spaces to keep names such as a director's full name together.
3. Combine overview words, genres, keywords, the first three cast members and the first director. Lowercase, then stem each token with NLTK's Porter stemmer. CountVectorizer removes English stop words and selects up to 5,000 vocabulary terms.
4. Compute cosine similarity as the dot product of two vectors divided by the product of their lengths. A larger value means closer alignment in this feature space. Keep the original stable descending sort, skip the first result and take the next five.
5. Add display metadata by TMDB ID. Write a classic JavaScript data file so a browser can load the app from disk without a fetch request. The dense vectors and cosine matrix exist only during the build. The 4,806 × 4,806 float64 matrix alone needs about 176 MiB. For a much larger catalogue, use sparse vectors and batched top-k retrieval.

## Identity and ranking

A row is a position in the export. A movie ID identifies a film across the app. The title join can cross-match credits for distinct films with identical names, producing 4,806 rows for 4,800 IDs. Preserving this behavior keeps the experiment reproducible. Joining by movie ID is a separate modelling change that requires a fresh evaluation.

Never sort the underlying array in place. Search and genre views sort copies of a unique-ID list. Similar movies come from the selected row's ordered references. The UI excludes the seed ID and previously seen IDs without adding replacement picks. They keep the order of the model scores. A selected movie can therefore have fewer than five recommendations.

## Runtime and delivery

- **world.js** manages the camera, collision bounds, movement, touch input and optional Web Audio. **sprite.js** draws a palette-swappable SVG avatar.
- **app.js** handles navigation, search, details and collections. Local storage keys start with `reelwalk.`. No account, shared database or viewing-history model is used.
- **site/** contains the complete public output. Movie art represents genres. Trailer links open an external YouTube search only when chosen.
- **vercel.json** runs the dependency-free release check and publishes only `site/`. Git integration uses the production branch for the live build and other branches for preview builds. Updating the recommendation logic requires regenerating and committing the catalogue.

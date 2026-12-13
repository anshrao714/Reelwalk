# How well do the recommendations match a film?

The evaluation asks whether recommended films share a genre with the selected title. It measures topical consistency. The source data contains no user histories or judgements of whether a specific pair is relevant, so these scores cannot establish viewer satisfaction or personalization quality.

## Design

Use the first row per TMDB ID, matching a search in the app. There are 4,800 query films. Of these, 4,772 have at least one genre. All movies can be candidates. Candidates without labels earn no match credit. Remove self IDs and repeated IDs after taking the five rows, as the UI does. Eleven release lists have fewer than five films. Missing slots score zero.

| Method | Genre P@5 | Genre nDCG@5 | Genre hit rate@5 | Unique titles reached | Coverage | Genre distance |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Random, seed 42 | 50.32% | 0.503 | 91.95% | 4,773 | 99.44% | 0.830 |
| Popularity | 51.82% | 0.528 | 95.24% | 6 | 0.13% | 0.637 |
| Without genre tags | 69.61% | 0.704 | 96.27% | 4,217 | 87.85% | 0.721 |
| Release | 89.67% | 0.900 | 99.04% | 4,015 | 83.65% | 0.583 |

Random samples distinct non-query IDs uniformly without replacement. Popularity orders unique IDs by the exported TMDB popularity value and skips the query. The two content-based runs use the same processing and stable ranking. The masked run refits the vectorizer after removing only explicit genre tags. Words in overviews and keywords can still suggest genre.

## Reading the scores

- **Genre precision@5** averages the number of slots sharing at least one genre with the query divided by five.
- **Genre nDCG@5** gives matches at rank *r* weight 1 / log₂(*r* + 1). Divide the sum by the ideal score of five matches, then average across labelled queries. The script verifies that five relevant neighbours exist for every labelled query.
- **Genre hit rate@5** counts labelled queries with at least one matching recommendation.
- **Catalogue coverage** counts distinct TMDB IDs recommended at least once for all queries, divided by 4,800.
- **Genre distance** is the mean of one minus the Jaccard similarity of every pair of labelled films within the same list. Larger values indicate more varied genre combinations.

The release uses genre tags directly. Removing them reduces genre precision by 20.06 percentage points but reaches 202 more distinct titles. The masked run still beats popularity by 17.78 points. Popular genres make a single match easy, so hit rate alone is particularly weak here. These comparisons cover this catalogue, with one fixed random run.

## Reproduce

Install the [ML dependencies](../ml/requirements.txt) and follow the [data instructions](../data/README.md). Run from the repository root.

```bash
python ml/recommender.py --check
python ml/evaluate.py
```

The evaluation reads the shipped catalogue, rebuilds the masked comparison in memory and writes [metrics.json](metrics.json). It never overwrites the release catalogue.

For a stronger next experiment, collect opt-in pairwise relevance labels for a stratified sample of queries. Randomize candidate order and compare rankings on labels hidden from model development.

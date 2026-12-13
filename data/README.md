# Rebuilding from TMDB 5000

Download the [TMDB 5000 Movie Dataset](https://www.kaggle.com/datasets/tmdb/tmdb-movie-metadata) and extract both CSVs in this directory. The app runs without these files. Keep the originals local.

| File | SHA-256 for this release |
| --- | --- |
| tmdb_5000_movies.csv | `1e0584a8dd374120e4ed4f2b81f0d2bd0eb95a554708e4a350d00ed5c46d2825` |
| tmdb_5000_credits.csv | `9d0050599ff88d40366c4841204b1489862bca346bfa46c20b05a65d14508435` |

From the repository root run `python ml/recommender.py --check`. A changed dataset, tokenizer or vocabulary can change the order of tied results. Review any differences before replacing the shipped catalogue.

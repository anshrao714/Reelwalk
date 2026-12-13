"""Rebuild Reelwalk's catalogue using the original notebook's feature and ranking rules."""
import argparse
import ast
import json
from pathlib import Path

import numpy as np
import pandas as pd
from nltk.stem.porter import PorterStemmer
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.metrics.pairwise import cosine_similarity

ROOT = Path(__file__).resolve().parents[1]
SITE_DATA = ROOT / "site" / "catalogue.js"


def prepare(folder):
    raw = pd.read_csv(folder / "tmdb_5000_movies.csv")
    credits = pd.read_csv(folder / "tmdb_5000_credits.csv")
    # Keep the notebook's title merge for reproducibility. Equal titles may cross-match.
    columns = ["id", "genres", "title", "keywords", "overview", "cast", "crew"]
    movies = raw.merge(credits, on="title")[columns].dropna().reset_index(drop=True)

    def names(items):
        return [item["name"].replace(" ", "") for item in items]

    for field in ("genres", "keywords"):
        movies[field] = movies[field].map(lambda value: names(ast.literal_eval(value)))
    movies["cast"] = movies["cast"].map(lambda value: names(ast.literal_eval(value)[:3]))
    movies["crew"] = movies["crew"].map(
        lambda value: names([p for p in ast.literal_eval(value) if p["job"] == "Director"][:1])
    )
    movies["overview"] = movies["overview"].str.split()
    return movies, raw.set_index("id")


def features(movies, include_genres=True):
    stemmer = PorterStemmer()
    tags = movies["overview"]
    if include_genres:
        tags = tags + movies["genres"]
    tags = tags + movies["keywords"] + movies["cast"] + movies["crew"]
    corpus = tags.map(
        lambda words: " ".join(stemmer.stem(w) for w in " ".join(words).lower().split())
    )
    vectorizer = CountVectorizer(max_features=5000, stop_words="english")
    return vectorizer.fit_transform(corpus).toarray()


def top_five(vectors):
    """Match the notebook's stable descending sort and [1:6] slice exactly."""
    similarity = cosine_similarity(vectors)
    return [np.argsort(-row, kind="stable")[1:6].tolist() for row in similarity]


def catalogue(movies, raw, ranked):
    records = []
    for i, row in enumerate(movies.itertuples(index=False)):
        info = raw.loc[row.id]
        records.append(dict(
            row=i, id=int(row.id), title=row.title, genres=row.genres,
            overview=" ".join(row.overview), recommendations=ranked[i],
            year=str(info.release_date)[:4] if pd.notna(info.release_date) else "",
            runtime=int(info.runtime) if pd.notna(info.runtime) else 0,
            rating=float(info.vote_average), votes=int(info.vote_count),
            popularity=round(float(info.popularity), 2),
        ))
    return records


def as_script(records):
    payload = json.dumps(records, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    return "window.reelwalkCatalogue = " + payload + ";\n"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=ROOT / "data")
    parser.add_argument("--check", action="store_true", help="Compare without overwriting")
    args = parser.parse_args()
    frame, details = prepare(args.data)
    output = as_script(catalogue(frame, details, top_five(features(frame))))
    if args.check:
        if output != SITE_DATA.read_text(encoding="utf-8"):
            raise SystemExit("Catalogue differs. Check CSV versions, package versions and score ties.")
        print(f"All {len(frame):,} rows match the browser catalogue.")
    else:
        SITE_DATA.write_text(output, encoding="utf-8")
        print(f"Wrote {len(frame):,} rows to {SITE_DATA}")

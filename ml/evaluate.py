"""Evaluate the visible lists with genre proxies, including a genre-blind control."""
import argparse
import itertools
import json
import math
import random
from pathlib import Path
from statistics import mean

from recommender import ROOT, SITE_DATA, features, prepare, top_five

K = 5
SEED = 42
DISCOUNTS = [1 / math.log2(i + 2) for i in range(K)]


def visible(rows, seed, ranks):
    """Mirror the browser. Skip the seed ID and repeated IDs without backfilling."""
    seen = {seed}
    for j in ranks:
        mid = rows[j]["id"]
        if mid not in seen:
            seen.add(mid)
            yield mid


def score(genres, lists):
    # All labelled queries have at least five other titles that share a genre.
    counts, gains, hits, pairwise = [], [], [], []
    reached = set()
    short = 0
    for seed, picks in lists.items():
        reached.update(picks)
        short += len(picks) < K
        if not genres[seed]:
            continue
        flags = [bool(genres[seed] & genres[p]) for p in picks]
        counts.append(sum(flags) / K)
        gains.append(sum(w for w, flag in zip(DISCOUNTS, flags) if flag) / sum(DISCOUNTS))
        hits.append(any(flags))
        for a, b in itertools.combinations(picks, 2):
            if genres[a] and genres[b]:
                pairwise.append(1 - len(genres[a] & genres[b]) / len(genres[a] | genres[b]))
    return dict(
        genre_precision_at_5=mean(counts),
        genre_ndcg_at_5=mean(gains),
        genre_hit_rate_at_5=mean(hits),
        catalogue_coverage=len(reached) / len(genres),
        reached_ids=len(reached),
        pairwise_genre_distance=mean(pairwise),
        short_lists=short,
    )


def evaluate(rows, masked):
    first = {}
    for r in rows:
        first.setdefault(r["id"], r["row"])
    genres = {mid: set(rows[i]["genres"]) for mid, i in first.items()}
    keys = list(first)
    # Verify ideal DCG instead of assuming rare genres have enough neighbours.
    members = {}
    for mid, labels in genres.items():
        for label in labels:
            members.setdefault(label, set()).add(mid)
    assert all(len(set.union(*(members[g] for g in labels))) > K
               for labels in genres.values() if labels)
    rng = random.Random(SEED)
    popular = sorted(keys, key=lambda m: -rows[first[m]]["popularity"])
    runs = {label: {} for label in ("random", "popular", "genre_masked", "release")}
    for mid, i in first.items():
        sample = rng.sample(keys, K + 1)
        runs["random"][mid] = [p for p in sample if p != mid][:K]
        runs["popular"][mid] = [p for p in popular[:K + 1] if p != mid][:K]
        runs["genre_masked"][mid] = list(visible(rows, mid, masked[i]))
        runs["release"][mid] = list(visible(rows, mid, rows[i]["recommendations"]))
    return dict(
        random_seed=SEED, rows=len(rows), unique_movies=len(first),
        labelled_queries=sum(bool(g) for g in genres.values()),
        genres=len(members), results={k: score(genres, v) for k, v in runs.items()},
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data", type=Path, default=ROOT / "data")
    parser.add_argument("--output", type=Path, default=ROOT / "docs" / "metrics.json")
    args = parser.parse_args()
    data = json.loads(SITE_DATA.read_text(encoding="utf-8").split(" = ", 1)[1].rstrip(";\n"))
    movies, _ = prepare(args.data)
    if list(movies.id) != [r["id"] for r in data]:
        raise SystemExit("Source rows differ from the release. Rebuild the catalogue first.")
    blind = top_five(features(movies, include_genres=False))
    result = evaluate(data, blind)
    out = json.dumps(result, indent=2) + "\n"
    args.output.write_text(out, encoding="utf-8")
    print(out)

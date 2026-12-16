# Planted bug: documents scoring zero (terms in every document) are kept in the results.
"""sd-049 Inverted index search: score = sum over query terms of tf × ln(N / df); zero scores dropped."""
import math
import re


def tokens(text):
    return re.findall(r"[a-z0-9]+", text.lower())


def solve(input):
    docs = input["docs"]
    index = {}
    for d in docs:
        for t in tokens(d["text"]):
            postings = index.setdefault(t, {})
            postings[d["id"]] = postings.get(d["id"], 0) + 1
    n = len(docs)
    scores = {}
    for term in dict.fromkeys(tokens(input["query"])):
        postings = index.get(term)
        if postings is None:
            continue
        idf = math.log(n / len(postings))
        for doc, tf in postings.items():
            scores[doc] = scores.get(doc, 0) + tf * idf
    ranked = [{"id": i, "score": s} for i, s in scores.items() if s >= 0]
    ranked.sort(key=lambda r: (-r["score"], r["id"]))
    return ranked

# Planted bug: the score is the raw dot product, not normalised by the vector lengths.
"""sd-047 Cosine nearest neighbours: score by cosine similarity, highest first, ties by id."""
import math


def norm(v):
    return math.sqrt(sum(x * x for x in v))


def solve(input):
    query = input["query"]
    qn = norm(query)
    if qn == 0:
        raise ValueError("The query vector is all zeros; cosine similarity is undefined")
    k = input["k"]
    if isinstance(k, bool) or k != int(k) or k < 1:
        raise ValueError("k must be a whole number ≥ 1")
    scored = []
    for item in input["items"]:
        v = item["vector"]
        if len(v) != len(query):
            raise ValueError(f"{item['id']}: dimension {len(v)} ≠ query dimension {len(query)}")
        vn = norm(v)
        if vn == 0:
            raise ValueError(f"{item['id']} is all zeros")
        dot = sum(x * q for x, q in zip(v, query))
        scored.append({"id": item["id"], "score": dot / qn})
    scored.sort(key=lambda s: (-s["score"], s["id"]))
    return scored[:int(k)]

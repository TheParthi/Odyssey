# Planted bug: words are not lower-cased, so "The" and "the" are counted separately.
"""sd-119 MapReduce word count with a combiner: each mapper pre-sums its words; the reducer finds the top word (ties alphabetical)."""
import re
from collections import Counter

WORD = re.compile(r"[A-Za-z']+")


def solve(input):
    splits = input["splits"]
    if len(splits) == 0:
        raise ValueError("At least one split (mapper) is needed")
    per_mapper = []
    totals = Counter()
    for docs in splits:
        local = Counter(w for doc in docs for w in WORD.findall(doc))
        per_mapper.append(len(local))
        totals.update(local)
    word, count = None, 0
    for w in sorted(totals):
        if totals[w] > count:
            word, count = w, totals[w]
    return {"word": word, "count": count, "perMapper": per_mapper}

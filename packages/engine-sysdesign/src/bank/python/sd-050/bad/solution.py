# Planted bug: the words are not lower-cased, so capitalised words never match the phrase.
"""sd-050 Phrase query: a positional index; the phrase starts at p when word i sits at p + i in the same doc."""
import re


def words(s):
    return re.findall(r"[a-z0-9]+", s)


def solve(input):
    q = words(input["phrase"])
    if not q:
        raise ValueError("The phrase has no words")
    index = {}
    for doc, text in input["docs"].items():
        for pos, w in enumerate(words(text)):
            index.setdefault(w, {}).setdefault(doc, []).append(pos)
    out = []
    for doc, starts in sorted(index.get(q[0], {}).items()):
        positions = [p for p in starts if all(p + i in index.get(w, {}).get(doc, []) for i, w in enumerate(q))]
        if positions:
            out.append({"doc": doc, "positions": positions})
    return out

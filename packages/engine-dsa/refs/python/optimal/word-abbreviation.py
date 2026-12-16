from typing import List


def _shorten(w, p):
    s = w[:p] + str(len(w) - p - 1) + w[-1]
    return s if len(s) < len(w) else w


def solve(words: List[str]) -> List[str]:
    kids = []
    count = []
    roots = {}
    for w in words:
        key = str(len(w)) + w[-1]
        if key not in roots:
            roots[key] = len(kids)
            kids.append({})
            count.append(0)
        node = roots[key]
        for ch in w:
            if ch not in kids[node]:
                kids[node][ch] = len(kids)
                kids.append({})
                count.append(0)
            node = kids[node][ch]
            count[node] += 1
    out = []
    for w in words:
        node = roots[str(len(w)) + w[-1]]
        k = 0
        while k == 0 or count[node] > 1:
            node = kids[node][w[k]]
            k += 1
        out.append(_shorten(w, k))
    return out

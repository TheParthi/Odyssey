from typing import List


def solve(words: List[str]) -> List[List[str]]:
    srt = sorted(words)
    L = len(srt[0])
    by_prefix = {}
    for w in srt:
        for p in range(L + 1):
            by_prefix.setdefault(w[:p], []).append(w)
    res = []
    square = []

    def place(k):
        if k == L:
            res.append(square[:])
            return
        prefix = ''.join(row[k] for row in square)
        for w in by_prefix.get(prefix, []):
            square.append(w)
            place(k + 1)
            square.pop()

    place(0)
    return res

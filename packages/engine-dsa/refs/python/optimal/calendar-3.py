from typing import List


def solve(books: List[List[int]]) -> List[int]:
    delta = {}
    out = []
    for start, end in books:
        delta[start] = delta.get(start, 0) + 1
        delta[end] = delta.get(end, 0) - 1
        live = best = 0
        for t in sorted(delta):
            live += delta[t]
            best = max(best, live)
        out.append(best)
    return out

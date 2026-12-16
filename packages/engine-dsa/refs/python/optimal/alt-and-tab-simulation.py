from typing import List


def solve(windows: List[int], queries: List[int]) -> List[int]:
    seen = set()
    out = []
    for q in reversed(queries):
        if q not in seen:
            seen.add(q)
            out.append(q)
    for w in windows:
        if w not in seen:
            out.append(w)
    return out

from typing import Any, List, Optional
from collections import deque
import heapq

def solve(n: int, m: int, languages: List[List[int]]) -> int:
    parent = list(range(m + 1))

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    silent = 0
    used = set()
    for known in languages:
        if not known:
            silent += 1
            continue
        for lang in known:
            used.add(lang)
            parent[find(lang)] = find(known[0])
    roots = {find(l) for l in used}
    if not roots:
        return n
    return silent + len(roots) - 1

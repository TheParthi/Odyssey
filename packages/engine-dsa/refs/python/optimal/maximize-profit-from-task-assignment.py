from typing import Any, List, Optional

def solve(workers: List[int], tasks: List[List[int]]) -> int:
    groups = {}
    for skill, profit in tasks:
        groups.setdefault(skill, []).append(profit)
    for lst in groups.values():
        lst.sort()
    total = 0
    for w in workers:
        lst = groups.get(w)
        if lst:
            total += lst.pop()
    extra = 0
    for lst in groups.values():
        if lst:
            extra = max(extra, lst[-1])
    return total + extra

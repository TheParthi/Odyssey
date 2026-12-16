from typing import Any, List, Optional


def solve(parent: List[int], value: List[int]) -> int:
    n = len(parent)
    total = [0] * n
    for u in range(n):
        a = u
        while a != -1:
            total[a] += value[u]
            a = parent[a]
    left = 0
    for u in range(n):
        gone = False
        a = u
        while a != -1:
            if total[a] == 0:
                gone = True
            a = parent[a]
        if not gone:
            left += 1
    return left

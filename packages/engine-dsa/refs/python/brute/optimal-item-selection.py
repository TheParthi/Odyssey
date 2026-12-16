from typing import Any, List, Optional

def solve(n: int, w: int, weights: List[int], values: List[int]) -> int:
    best = 0

    def pick(i, load, worth):
        nonlocal best
        if load > w:
            return
        if i == n:
            best = max(best, worth)
            return
        pick(i + 1, load + weights[i], worth + values[i])
        pick(i + 1, load, worth)

    pick(0, 0, 0)
    return best

from typing import List


def solve(weights: List[int], values: List[int], capacity: int) -> int:
    best = [0] * (capacity + 1)
    for wi, vi in zip(weights, values):
        for w in range(capacity, wi - 1, -1):
            best[w] = max(best[w], vi + best[w - wi])
    return best[capacity]

import sys
from typing import List


def solve(weights: List[int], values: List[int], capacity: int) -> int:
    sys.setrecursionlimit(10000)

    def best(i: int, w: int) -> int:
        if i < 0:
            return 0
        return max(best(i - 1, w), values[i] + best(i - 1, w - weights[i]) if weights[i] <= w else 0)

    return best(len(weights) - 1, capacity)

import sys
from typing import List


def solve(arr: List[int]) -> int:
    sys.setrecursionlimit(10000)

    def best(i: int, last: float, down: bool) -> int:
        if i == len(arr):
            return 0
        skip = best(i + 1, last, down)
        up = 1 + best(i + 1, arr[i], False) if not down and arr[i] > last else 0
        fall = 1 + best(i + 1, arr[i], True) if arr[i] < last else 0
        return max(skip, up, fall)

    return best(0, float('-inf'), False)

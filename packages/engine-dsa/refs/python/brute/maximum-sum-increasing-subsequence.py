import sys
from typing import List


def solve(arr: List[int]) -> int:
    sys.setrecursionlimit(10000)
    n = len(arr)

    def go(i, prev):
        if i == n:
            return 0
        best = go(i + 1, prev)
        if prev == -1 or arr[prev] < arr[i]:
            best = max(best, arr[i] + go(i + 1, i))
        return best

    return go(0, -1)

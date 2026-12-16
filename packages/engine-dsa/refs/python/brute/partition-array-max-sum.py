import sys
from typing import List


def solve(arr: List[int], k: int) -> int:
    sys.setrecursionlimit(20000)
    n = len(arr)

    def f(i: int) -> int:
        if i == n:
            return 0
        best = 0
        big = 0
        for j in range(i, min(n, i + k)):
            big = max(big, arr[j])
            best = max(best, big * (j - i + 1) + f(j + 1))
        return best

    return f(0)

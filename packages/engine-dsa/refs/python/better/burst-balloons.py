import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(20000)
    a = [1] + nums + [1]
    memo = [[-1] * len(a) for _ in a]

    def best(i: int, j: int) -> int:
        if i > j:
            return 0
        if memo[i][j] != -1:
            return memo[i][j]
        most = 0
        for k in range(i, j + 1):
            most = max(most, a[i - 1] * a[k] * a[j + 1] + best(i, k - 1) + best(k + 1, j))
        memo[i][j] = most
        return most

    return best(1, len(nums))

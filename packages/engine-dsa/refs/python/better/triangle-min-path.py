import sys
from typing import List


def solve(triangle: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    last = len(triangle) - 1
    memo = [[None] * len(row) for row in triangle]

    def best(r: int, c: int) -> int:
        if r == last:
            return triangle[r][c]
        if memo[r][c] is not None:
            return memo[r][c]
        memo[r][c] = triangle[r][c] + min(best(r + 1, c), best(r + 1, c + 1))
        return memo[r][c]

    return best(0, 0)

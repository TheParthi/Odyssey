import sys
from typing import List


def solve(triangle: List[List[int]]) -> int:
    sys.setrecursionlimit(10000)
    last = len(triangle) - 1

    def best(r: int, c: int) -> int:
        if r == last:
            return triangle[r][c]
        return triangle[r][c] + min(best(r + 1, c), best(r + 1, c + 1))

    return best(0, 0)

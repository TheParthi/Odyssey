from typing import List


def solve(workers: List[List[int]], bikes: List[List[int]]) -> int:
    m = len(bikes)
    memo = [None] * (1 << m)

    def assign(i, mask):
        if i == len(workers):
            return 0
        if memo[mask] is not None:
            return memo[mask]
        best = float('inf')
        for j in range(m):
            if not mask & (1 << j):
                d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1])
                best = min(best, d + assign(i + 1, mask | (1 << j)))
        memo[mask] = best
        return best

    return assign(0, 0)

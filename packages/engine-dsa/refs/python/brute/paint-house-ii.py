from typing import List


def solve(costs: List[List[int]]) -> int:
    k = len(costs[0])

    def paint(i: int, prev: int):
        if i == len(costs):
            return 0
        best = float('inf')
        for c in range(k):
            if c != prev:
                best = min(best, costs[i][c] + paint(i + 1, c))
        return best

    return paint(0, -1)

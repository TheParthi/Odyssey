from typing import List


def solve(prices: List[int], k: int) -> int:
    after = [[0] * (k + 1), [0] * (k + 1)]
    for day in range(len(prices) - 1, -1, -1):
        cur = [[0] * (k + 1), [0] * (k + 1)]
        for left in range(1, k + 1):
            cur[0][left] = max(after[0][left], -prices[day] + after[1][left])
            cur[1][left] = max(after[1][left], prices[day] + after[0][left - 1])
        after = cur
    return after[0][k]

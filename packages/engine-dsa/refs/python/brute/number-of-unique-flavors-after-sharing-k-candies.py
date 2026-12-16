from typing import List


def solve(candies: List[int], k: int) -> int:
    best = 0
    n = len(candies)
    i = 0
    while i + k <= n:
        kept = {candies[j] for j in range(n) if j < i or j >= i + k}
        best = max(best, len(kept))
        i += 1
    return best

from typing import List


def solve(cards: List[int], k: int) -> int:
    n = len(cards)
    best = 0
    for left in range(k + 1):
        total = sum(cards[:left]) + sum(cards[n - 1 - i] for i in range(k - left))
        best = max(best, total)
    return best

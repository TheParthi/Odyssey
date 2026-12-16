from typing import Any, List, Optional


def solve(cards: List[int], k: int) -> int:
    n = len(cards)
    total = sum(cards[:k])
    best = total
    for r in range(1, k + 1):
        total += cards[n - r] - cards[k - r]
        best = max(best, total)
    return best
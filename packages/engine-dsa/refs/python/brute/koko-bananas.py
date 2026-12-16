from typing import List


def solve(piles: List[int], h: int) -> int:
    top = max(piles)
    for d in range(1, top):
        total = 0
        for v in piles:
            total += -(-v // d)
        if total <= h:
            return d
    return top

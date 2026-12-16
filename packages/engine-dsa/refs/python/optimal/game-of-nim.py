from typing import List


def solve(piles: List[int]) -> bool:
    x = 0
    for p in piles:
        x ^= p
    return x != 0

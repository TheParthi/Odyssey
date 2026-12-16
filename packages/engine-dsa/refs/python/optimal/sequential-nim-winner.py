from typing import List


def solve(piles: List[int]) -> bool:
    k = 0
    while k < len(piles) and piles[k] == 1:
        k += 1
    if k == len(piles):
        return k % 2 == 1
    return k % 2 == 0

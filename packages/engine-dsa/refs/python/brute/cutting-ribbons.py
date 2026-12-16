from typing import List


def solve(ribbons: List[int], k: int) -> int:
    longest = max(ribbons)
    for x in range(longest, 0, -1):
        pieces = 0
        for r in ribbons:
            pieces += r // x
        if pieces >= k:
            return x
    return 0

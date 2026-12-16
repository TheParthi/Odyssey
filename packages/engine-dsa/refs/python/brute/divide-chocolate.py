from typing import List


def solve(sweetness: List[int], k: int) -> int:
    total = sum(sweetness)
    for x in range(total // (k + 1), 1, -1):
        pieces = 0
        cur = 0
        for v in sweetness:
            cur += v
            if cur >= x:
                pieces += 1
                cur = 0
        if pieces >= k + 1:
            return x
    return 1

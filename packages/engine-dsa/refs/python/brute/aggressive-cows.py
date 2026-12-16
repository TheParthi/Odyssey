from typing import List


def solve(stalls: List[int], cows: int) -> int:
    s = sorted(stalls)
    best = 0
    for d in range(1, s[-1] - s[0] + 1):
        placed, last = 1, s[0]
        for x in s[1:]:
            if x - last >= d:
                placed += 1
                last = x
        if placed < cows:
            break
        best = d
    return best

from typing import List


def solve(lo: int, hi: int) -> List[int]:
    out = []
    for x in range(lo, hi + 1):
        s = str(x)
        if s == s[::-1]:
            out.append(x)
    return out

from typing import List


def solve(s: str) -> str:
    for end in range(len(s), 1, -1):
        lo, hi = 0, end - 1
        while lo < hi and s[lo] == s[hi]:
            lo += 1
            hi -= 1
        if lo >= hi:
            return s[end:][::-1] + s
    return s[1:][::-1] + s

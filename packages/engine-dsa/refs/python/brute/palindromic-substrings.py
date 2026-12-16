from typing import Any, List, Optional


def solve(s: str) -> int:
    count = 0
    for i in range(len(s)):
        for j in range(i, len(s)):
            lo, hi = i, j
            while lo < hi and s[lo] == s[hi]:
                lo += 1
                hi -= 1
            if lo >= hi:
                count += 1
    return count

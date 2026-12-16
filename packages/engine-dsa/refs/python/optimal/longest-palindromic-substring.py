from typing import Any, List, Optional

def solve(s: str) -> str:
    start, length = 0, 1
    for c in range(2 * len(s) - 1):
        lo = c // 2
        hi = lo + c % 2
        while lo >= 0 and hi < len(s) and s[lo] == s[hi]:
            lo -= 1
            hi += 1
        if hi - lo - 1 > length:
            start = lo + 1
            length = hi - lo - 1
    return s[start:start + length]

from typing import Any, List, Optional

def solve(r: int, c: int) -> int:
    n = r - 1
    k = min(c - 1, r - c)
    res = 1
    for i in range(k):
        res = res * (n - i) // (i + 1)
    return res

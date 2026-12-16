from typing import Any, List, Optional


def solve(s: str) -> int:
    count = 0
    n = len(s)
    for i in range(n):
        for j in range(i, n):
            if s[i] == s[j]:
                count += 1
    return count

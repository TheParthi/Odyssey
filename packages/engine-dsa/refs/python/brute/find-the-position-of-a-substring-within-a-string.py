from typing import Any, List, Optional


def solve(text: str, pattern: str) -> int:
    n = len(text)
    m = len(pattern)
    for start in range(n - m + 1):
        k = 0
        while k < m and text[start + k] == pattern[k]:
            k += 1
        if k == m:
            return start
    return -1

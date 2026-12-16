from typing import Any, List, Optional


def solve(s: str) -> int:
    n = len(s)
    for length in range(n - 1, 0, -1):
        for i in range(n - length + 1):
            for j in range(i + 1, n - length + 1):
                if s[i:i + length] == s[j:j + length]:
                    return length
    return 0

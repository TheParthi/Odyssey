from typing import Any, List, Optional


def solve(first: str, second: str) -> int:
    best = float('inf')
    count = 0
    n = len(first)
    m = len(second)
    for i in range(n):
        for x in range(m):
            length = 0
            while i + length < n and x + length < m and first[i + length] == second[x + length]:
                diff = i + length - x
                if diff < best:
                    best = diff
                    count = 1
                elif diff == best:
                    count += 1
                length += 1
    return count

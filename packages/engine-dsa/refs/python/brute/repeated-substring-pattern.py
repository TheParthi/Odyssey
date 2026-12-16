from typing import Any, List, Optional

def solve(s: str) -> bool:
    n = len(s)
    for size in range(1, n):
        if n % size != 0:
            continue
        if s[:size] * (n // size) == s:
            return True
    return False

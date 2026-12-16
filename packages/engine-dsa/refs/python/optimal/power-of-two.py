from typing import Any, List, Optional


def solve(n: int) -> bool:
    if n <= 0:
        return False
    return (n & (n - 1)) == 0

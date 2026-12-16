from typing import Any, List, Optional

def solve(n: int) -> int:
    if n == 0:
        return 0
    return 1 + (n - 1) % 9

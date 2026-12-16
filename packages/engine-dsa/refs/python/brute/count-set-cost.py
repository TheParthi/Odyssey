from typing import Any, List, Optional

def solve(n: int, k: int) -> int:
    count = 0
    for b in range(31):
        if (n >> b) & 1:
            count += 1
    return count * k

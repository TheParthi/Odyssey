from typing import Any, List, Optional

def solve(N: int) -> str:
    left = abs(N)
    while left >= 2:
        left -= 2
    return 'Even' if left == 0 else 'Odd'

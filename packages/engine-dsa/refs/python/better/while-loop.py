from typing import Any, List, Optional

def solve(d: int) -> int:
    n = 10 if d == 0 else d
    found = 0
    total = 0
    while found < 50:
        total += n
        found += 1
        n += 10
    return total

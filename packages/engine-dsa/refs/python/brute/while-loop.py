from typing import Any, List, Optional

def solve(d: int) -> int:
    found = 0
    total = 0
    n = 1
    while found < 50:
        if n % 10 == d:
            found += 1
            total += n
        n += 1
    return total

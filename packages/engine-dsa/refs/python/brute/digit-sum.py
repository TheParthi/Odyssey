from typing import Any, List, Optional

def solve(N: int) -> int:
    text = str(N)
    total = 0
    for ch in text:
        if ch.isdigit():
            total += int(ch)
    return total

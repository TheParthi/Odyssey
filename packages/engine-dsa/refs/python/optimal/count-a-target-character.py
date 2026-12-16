from typing import Any, List, Optional

def solve(s: str, target: str) -> int:
    count = 0
    for ch in s:
        if ch == target:
            count += 1
    return count

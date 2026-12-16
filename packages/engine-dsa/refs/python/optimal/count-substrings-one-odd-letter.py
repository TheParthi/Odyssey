from typing import Any, List, Optional

def solve(s: str) -> int:
    seen = {0: 1}
    mask = 0
    count = 0
    for ch in s:
        mask ^= 1 << (ord(ch) - 97)
        count += seen.get(mask, 0)
        for b in range(10):
            count += seen.get(mask ^ (1 << b), 0)
        seen[mask] = seen.get(mask, 0) + 1
    return count

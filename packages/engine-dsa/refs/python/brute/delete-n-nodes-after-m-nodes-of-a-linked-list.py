from typing import Any, List, Optional

def solve(values: List[int], m: int, n: int) -> List[int]:
    kept = []
    pos = 0
    for value in values:
        if pos % (m + n) < m:
            kept.append(value)
        pos += 1
    return list(kept)

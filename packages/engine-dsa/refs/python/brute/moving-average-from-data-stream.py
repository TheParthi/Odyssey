from typing import Any, List, Optional

def solve(size: int, stream: List[int]) -> List[float]:
    seen = []
    out = []
    for val in stream:
        seen.append(val)
        start = max(0, len(seen) - size)
        total = 0
        for j in range(start, len(seen)):
            total += seen[j]
        out.append(total / (len(seen) - start))
    return out

from typing import Any, List, Optional

def solve(arr: List[int]) -> List[int]:
    seen = set()
    out = []
    for x in arr:
        if x in seen:
            continue
        seen.add(x)
        out.append(x)
    return out

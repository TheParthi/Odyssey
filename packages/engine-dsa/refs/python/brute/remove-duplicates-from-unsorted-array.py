from typing import Any, List, Optional


def solve(arr: List[int]) -> List[int]:
    out = []
    for x in arr:
        seen = False
        for y in out:
            if y == x:
                seen = True
                break
        if not seen:
            out.append(x)
    return out

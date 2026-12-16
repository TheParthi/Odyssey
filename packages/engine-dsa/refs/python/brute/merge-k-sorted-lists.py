from typing import Any, List, Optional

def solve(lists: List[List[int]]) -> List[int]:
    out = []
    for l in lists:
        out.extend(l)
    out.sort()
    return out

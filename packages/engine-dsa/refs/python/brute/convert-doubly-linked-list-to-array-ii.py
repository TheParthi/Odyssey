from typing import Any, List, Optional

def solve(values: List[int], pos: int) -> List[int]:
    at = pos - 1
    out = [values[at]]
    for p in range(at - 1, -1, -1):
        out.insert(0, values[p])
    for q in range(at + 1, len(values)):
        out.append(values[q])
    return out

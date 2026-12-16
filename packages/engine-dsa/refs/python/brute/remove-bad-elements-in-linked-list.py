from typing import Any, List, Optional

def solve(values: List[int], val: int) -> List[int]:
    kept = []
    for value in values:
        if value != val:
            kept.append(value)
    return list(kept)

from typing import Any, List, Optional

def solve(people: List[int], limit: int) -> int:
    w = sorted(people)
    lo, hi, boats = 0, len(w) - 1, 0
    while lo <= hi:
        if w[lo] + w[hi] <= limit:
            lo += 1
        hi -= 1
        boats += 1
    return boats

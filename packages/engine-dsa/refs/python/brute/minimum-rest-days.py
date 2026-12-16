from typing import Any, List, Optional

def solve(arr: List[int]) -> int:
    def fewest(d, last):
        if d == len(arr):
            return 0
        best = 1 + fewest(d + 1, 0)
        if (arr[d] & 1) and last != 1:
            best = min(best, fewest(d + 1, 1))
        if (arr[d] & 2) and last != 2:
            best = min(best, fewest(d + 1, 2))
        return best

    return fewest(0, 0)

from typing import Any, List, Optional


def solve(arr: List[int]) -> int:
    count = 0
    for x in arr:
        for y in arr:
            if y == x + 1:
                count += 1
                break
    return count

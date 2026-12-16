from typing import Any, List, Optional


def solve(arr: List[int], k: int) -> int:
    found = -1
    for i in range(len(arr)):
        if arr[i] == k and found == -1:
            found = i
    return found

from typing import Any, List, Optional


def solve(arr: List[int]) -> List[int]:
    freq = {}
    for x in arr:
        freq[x] = freq.get(x, 0) + 1
    return sorted(arr, key=lambda x: (-freq[x], x))

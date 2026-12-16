from typing import Any, List, Optional

def solve(arr: List[int], queries: List[int]) -> List[List[int]]:
    out = []
    for target in queries:
        index = -1
        comps = 0
        low, high = 0, len(arr) - 1
        while low <= high:
            comps += 1
            mid = low + (high - low) // 2
            if arr[mid] == target:
                index = mid
                break
            elif arr[mid] < target:
                low = mid + 1
            else:
                high = mid - 1
        seq = len(arr) if index == -1 else index + 1
        out.append([index, seq, comps])
    return out

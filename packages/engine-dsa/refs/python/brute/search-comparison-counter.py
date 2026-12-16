from typing import Any, List, Optional

def solve(arr: List[int], queries: List[int]) -> List[List[int]]:
    out = []
    for target in queries:
        index = -1
        seq = 0
        for i in range(len(arr)):
            seq += 1
            if arr[i] == target:
                index = i
                break
        binc = 0
        low, high = 0, len(arr) - 1
        while low <= high:
            binc += 1
            mid = low + (high - low) // 2
            if arr[mid] == target:
                break
            elif arr[mid] < target:
                low = mid + 1
            else:
                high = mid - 1
        out.append([index, seq, binc])
    return out

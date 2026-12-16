from typing import Any, List, Optional

def solve(arr: List[int], indices: List[int]) -> List[int]:
    out = []
    for q in indices:
        count = 0
        for j in range(q + 1, len(arr)):
            if arr[j] > arr[q]:
                count += 1
        out.append(count)
    return out

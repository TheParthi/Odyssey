from typing import Any, List, Optional

def solve(numbers: List[int], target: int) -> List[int]:
    for i in range(len(numbers)):
        need = target - numbers[i]
        lo, hi = i + 1, len(numbers) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if numbers[mid] == need:
                return [i + 1, mid + 1]
            elif numbers[mid] < need:
                lo = mid + 1
            else:
                hi = mid - 1
    return []

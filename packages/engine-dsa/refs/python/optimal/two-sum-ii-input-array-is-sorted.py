from typing import Any, List, Optional

def solve(numbers: List[int], target: int) -> List[int]:
    lo, hi = 0, len(numbers) - 1
    s = numbers[lo] + numbers[hi]
    while s != target:
        if s < target:
            lo += 1
        else:
            hi -= 1
        s = numbers[lo] + numbers[hi]
    return [lo + 1, hi + 1]

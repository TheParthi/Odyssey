from typing import Any, List, Optional

def solve(nums: List[int]) -> List[int]:
    return sorted(nums, key=lambda x: (abs(x), x))

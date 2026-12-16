from typing import Any, List, Optional

def solve(nums1: List[int], nums2: List[int], k: int) -> List[int]:
    sums = [x + y for x in nums1 for y in nums2]
    sums.sort(reverse=True)
    return sums[:k]

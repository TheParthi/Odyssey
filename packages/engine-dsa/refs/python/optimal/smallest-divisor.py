from typing import Any, List, Optional

def solve(nums: List[int], limit: int) -> int:
    lo, hi = 1, max(nums)
    ans = hi
    while lo <= hi:
        mid = lo + (hi - lo) // 2
        total = sum(-(-v // mid) for v in nums)
        if total <= limit:
            ans = mid
            hi = mid - 1
        else:
            lo = mid + 1
    return ans

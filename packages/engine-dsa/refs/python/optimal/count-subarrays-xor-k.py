from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    seen = {0: 1}
    xr = 0
    count = 0
    for v in nums:
        xr ^= v
        count += seen.get(xr ^ k, 0)
        seen[xr] = seen.get(xr, 0) + 1
    return count

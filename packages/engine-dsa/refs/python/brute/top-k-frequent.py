from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> List[int]:
    count = {}
    for x in nums:
        count[x] = count.get(x, 0) + 1
    keys = sorted(count, key=lambda x: (-count[x], x))
    return keys[:k]

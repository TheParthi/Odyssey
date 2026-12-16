from typing import Any, List, Optional

def solve(k: int, nums: List[int], adds: List[int]) -> List[int]:
    seen = list(nums)
    out = []
    for x in adds:
        seen.append(x)
        out.append(sorted(seen, reverse=True)[k - 1])
    return out

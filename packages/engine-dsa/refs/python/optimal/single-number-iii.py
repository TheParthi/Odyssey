from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    xor = 0
    for v in nums:
        xor ^= v
    low = xor & -xor
    a = b = 0
    for v in nums:
        if v & low:
            a ^= v
        else:
            b ^= v
    return [a, b] if a < b else [b, a]

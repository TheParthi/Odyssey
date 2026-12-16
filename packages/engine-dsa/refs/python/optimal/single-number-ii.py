from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    ones = twos = 0
    for v in nums:
        ones = (ones ^ v) & ~twos
        twos = (twos ^ v) & ~ones
    return ones

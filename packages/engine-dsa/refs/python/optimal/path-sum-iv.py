from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    value = {}
    for code in nums:
        value[code // 10] = code % 10
    total = 0

    def walk(key, s):
        nonlocal total
        if key not in value:
            return
        here = s + value[key]
        left = (key // 10 + 1) * 10 + 2 * (key % 10) - 1
        right = left + 1
        if left not in value and right not in value:
            total += here
            return
        walk(left, here)
        walk(right, here)

    walk(nums[0] // 10, 0)
    return total

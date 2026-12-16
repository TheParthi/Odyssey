from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    found = []
    for mask in range(1 << (n - 1)):
        total = nums[0]
        for i in range(1, n):
            if (mask >> (i - 1)) & 1:
                total -= nums[i]
            else:
                total += nums[i]
        if total not in found:
            found.append(total)
    return sorted(found)

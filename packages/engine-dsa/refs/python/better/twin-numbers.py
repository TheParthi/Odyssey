from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    freq = {}
    for x in nums:
        freq[x] = freq.get(x, 0) + 1
    k = 0
    while freq[nums[k]] != 2:
        k += 1
    return nums[k]

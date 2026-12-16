from typing import Any, List, Optional


def solve(nums: List[int], k: int) -> int:
    total = 0
    for s in range(len(nums) - k + 1):
        count = {}
        for i in range(s, s + k):
            count[nums[i]] = count.get(nums[i], 0) + 1
        mode = 0
        freq = 0
        for v, f in count.items():
            if f > freq or (f == freq and v < mode):
                mode = v
                freq = f
        total += mode * freq
    return total

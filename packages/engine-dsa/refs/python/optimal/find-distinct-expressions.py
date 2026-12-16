from typing import List


def solve(nums: List[int]) -> List[int]:
    reach = {nums[0]}
    for x in nums[1:]:
        nxt = set()
        for v in reach:
            nxt.add(v + x)
            nxt.add(v - x)
        reach = nxt
    return sorted(reach)

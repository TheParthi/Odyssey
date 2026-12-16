from typing import List


def solve(nums: List[int]) -> List[int]:
    out = []
    for x in nums:
        if x not in out:
            out.append(x)
    return out

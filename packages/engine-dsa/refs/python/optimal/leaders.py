from typing import List


def solve(nums: List[int]) -> List[int]:
    out = []
    mx = float("-inf")
    for x in reversed(nums):
        if x > mx:
            out.append(x)
            mx = x
    out.reverse()
    return out

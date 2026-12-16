from typing import List


def solve(nums: List[int]) -> List[int]:
    out = []

    def go(i, s):
        if i == len(nums):
            out.append(s)
            return
        go(i + 1, s + nums[i])
        go(i + 1, s)

    go(0, 0)
    out.sort()
    return out

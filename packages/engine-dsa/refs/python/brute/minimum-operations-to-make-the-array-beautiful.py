from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    cap = 2 * max(nums)

    def cost(i, prev):
        if i == len(nums):
            return 0
        best = -1
        v = prev
        while v < cap:
            if v >= nums[i]:
                sub = cost(i + 1, v)
                if sub >= 0:
                    total = v - nums[i] + sub
                    if best < 0 or total < best:
                        best = total
            v += prev
        return best

    return cost(1, nums[0])

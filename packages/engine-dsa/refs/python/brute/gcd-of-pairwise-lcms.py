from typing import List


def solve(nums: List[int]) -> int:
    ans = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            x, y = nums[i], nums[j]
            while y > 0:
                x, y = y, x % y
            lcm = (nums[i] // x) * nums[j]
            g, h = ans, lcm
            while h > 0:
                g, h = h, g % h
            ans = g
    return ans

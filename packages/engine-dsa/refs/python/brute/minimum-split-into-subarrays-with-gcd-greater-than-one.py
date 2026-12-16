from typing import List


def solve(nums: List[int]) -> int:
    def gcd(a, b):
        while b:
            a, b = b, a % b
        return a

    def best(start: int) -> int:
        if start == len(nums):
            return 0
        fewest = len(nums) + 1
        g = 0
        for end in range(start, len(nums)):
            g = gcd(g, nums[end])
            if g > 1:
                fewest = min(fewest, 1 + best(end + 1))
        return fewest

    return best(0)

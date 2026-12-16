from typing import List


def solve(nums: List[int]) -> int:
    def best(lo: int, hi: int) -> int:
        if hi - lo + 1 <= 2:
            return 0
        a = nums[lo] + nums[lo + 1] + best(lo + 2, hi)
        b = nums[hi - 1] + nums[hi] + best(lo, hi - 2)
        c = nums[lo] + nums[hi] + best(lo + 1, hi - 1)
        return max(a, b, c)

    return best(0, len(nums) - 1)

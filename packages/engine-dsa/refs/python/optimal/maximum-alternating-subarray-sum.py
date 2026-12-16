from typing import List


def solve(nums: List[int]) -> int:
    NEG = -10**15
    plus = nums[0]
    minus = NEG
    ans = nums[0]
    for i in range(1, len(nums)):
        np_ = max(minus + nums[i], nums[i])
        nm = plus - nums[i]
        plus, minus = np_, nm
        ans = max(ans, plus, minus)
    return ans

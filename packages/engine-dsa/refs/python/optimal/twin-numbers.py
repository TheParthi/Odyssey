from typing import List


def solve(nums: List[int]) -> int:
    ans = 0
    for b in range(14):
        ones = sum((x >> b) & 1 for x in nums)
        if ones % 3 == 2:
            ans |= 1 << b
    return ans

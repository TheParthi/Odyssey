from typing import List


def solve(nums: List[int]) -> int:
    group = [0] * 32
    count = 0
    for x in nums:
        top = x.bit_length() - 1
        count += group[top]
        group[top] += 1
    return count

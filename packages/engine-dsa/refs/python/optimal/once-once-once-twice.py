from typing import List


def solve(nums: List[int]) -> List[int]:
    ones = twos = 0
    for x in nums:
        ones = (ones ^ x) & ~twos
        twos = (twos ^ x) & ~ones
    m = ones | twos
    d = m & -m
    a1 = b1 = a0 = b0 = 0
    for x in nums:
        if x & d:
            a1 = (a1 ^ x) & ~b1
            b1 = (b1 ^ x) & ~a1
        else:
            a0 = (a0 ^ x) & ~b0
            b0 = (b0 ^ x) & ~a0
    return [a1 | a0, b1 | b0]

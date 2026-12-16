from typing import List


def solve(nums: List[int]) -> int:
    def gcd(a, b):
        while b:
            a, b = b, a % b
        return a
    pieces = 1
    g = 0
    for x in nums:
        g = gcd(g, x)
        if g == 1:
            pieces += 1
            g = x
    return pieces

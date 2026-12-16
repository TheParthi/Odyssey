from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    suf = [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        a, b = nums[i], suf[i + 1]
        while b > 0:
            a, b = b, a % b
        suf[i] = a
    ans = 0
    for i in range(n - 1):
        a, b = nums[i], suf[i + 1]
        while b > 0:
            a, b = b, a % b
        lcm = (nums[i] // a) * suf[i + 1]
        c, d = ans, lcm
        while d > 0:
            c, d = d, c % d
        ans = c
    return ans

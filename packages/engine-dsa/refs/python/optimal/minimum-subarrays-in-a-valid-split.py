from typing import List


def solve(nums: List[int]) -> int:
    def gcd(a, b):
        while b:
            a, b = b, a % b
        return a
    n = len(nums)
    INF = n + 1
    f = [INF] * (n + 1)
    f[n] = 0
    for start in range(n - 1, -1, -1):
        for end in range(start, n):
            if gcd(nums[start], nums[end]) > 1:
                f[start] = min(f[start], 1 + f[end + 1])
    return -1 if f[0] >= INF else f[0]

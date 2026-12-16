from typing import List


def gcd(a: int, b: int) -> int:
    while b > 0:
        a, b = b, a % b
    return a


def solve(nums: List[int]) -> int:
    pg = []
    mx = 0
    for x in nums:
        mx = max(mx, x)
        pg.append(gcd(x, mx))
    pg.sort()
    total = 0
    lo, hi = 0, len(pg) - 1
    while lo < hi:
        total += gcd(pg[lo], pg[hi])
        lo += 1
        hi -= 1
    return total

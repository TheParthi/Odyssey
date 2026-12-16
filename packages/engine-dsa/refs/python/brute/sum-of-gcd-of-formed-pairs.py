from typing import List


def solve(nums: List[int]) -> int:
    def gcd(a: int, b: int) -> int:
        while b > 0:
            a, b = b, a % b
        return a

    n = len(nums)
    pg = []
    for i in range(n):
        mx = 0
        for j in range(i + 1):
            mx = max(mx, nums[j])
        pg.append(gcd(nums[i], mx))
    for x in range(n):
        for y in range(x + 1, n):
            if pg[y] < pg[x]:
                pg[x], pg[y] = pg[y], pg[x]
    total = 0
    for p in range(n // 2):
        total += gcd(pg[p], pg[n - 1 - p])
    return total

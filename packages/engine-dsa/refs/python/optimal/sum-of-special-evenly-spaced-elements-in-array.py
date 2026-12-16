import math
from typing import List


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    MOD = 1000000007
    n = len(nums)
    limit = math.ceil(math.sqrt(n))
    suf = [[]]
    for y in range(1, limit):
        row = [0] * n
        for i in range(n - 1, -1, -1):
            row[i] = (nums[i] + (row[i + y] if i + y < n else 0)) % MOD
        suf.append(row)
    ans = []
    for x, gap in queries:
        if gap < limit:
            ans.append(suf[gap][x])
        else:
            total = 0
            for j in range(x, n, gap):
                total = (total + nums[j]) % MOD
            ans.append(total)
    return ans

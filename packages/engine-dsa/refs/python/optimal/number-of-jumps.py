from bisect import bisect_right
from typing import List


def solve(nums: List[int], k: int) -> int:
    vals = sorted(nums)
    m = len(vals)
    tree = [0] * (m + 1)
    count = 0
    seen = 0
    for i in range(len(nums) - 1, -1, -1):
        t = bisect_right(vals, nums[i] + k)
        le = 0
        while t > 0:
            le += tree[t]
            t -= t & -t
        count += seen - le
        t = bisect_right(vals, nums[i])
        while t <= m:
            tree[t] += 1
            t += t & -t
        seen += 1
    return count

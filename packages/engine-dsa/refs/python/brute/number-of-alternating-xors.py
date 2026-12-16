import sys
from typing import List


def solve(nums: List[int], target1: int, target2: int) -> int:
    MOD = 1000000007
    n = len(nums)
    sys.setrecursionlimit(10000 + 4 * n)

    def count(start, want):
        if start == n:
            return 1
        ways = 0
        x = 0
        for end in range(start, n):
            x ^= nums[end]
            if x == want:
                nxt = target2 if want == target1 else target1
                ways = (ways + count(end + 1, nxt)) % MOD
        return ways

    return count(0, target1)

import sys
from typing import List


def solve(nums: List[int]) -> int:
    sys.setrecursionlimit(10000)
    MOD = 1000000007
    total = [0]
    n = len(nums)

    def extend(j: int, direction: int, s: int) -> None:
        total[0] = (total[0] + s) % MOD
        for t in range(j + 1, n):
            step = nums[t] - nums[j]
            if (direction != 0 and step == direction) or (direction == 0 and (step == 1 or step == -1)):
                extend(t, step, s + nums[t])

    for s in range(n):
        extend(s, 0, nums[s])
    return total[0] % MOD

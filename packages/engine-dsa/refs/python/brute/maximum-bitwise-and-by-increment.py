from typing import List


def solve(nums: List[int], k: int, m: int) -> int:
    top = 0
    while (1 << top) <= max(nums) + k:
        top += 1

    def cost(x: int, target: int) -> int:
        y = x
        for c in range(top - 1, -1, -1):
            if (target >> c) & 1 == 1 and (y >> c) & 1 == 0:
                y = ((y >> c) | 1) << c
        return y - x

    for v in range((1 << top) - 1, 0, -1):
        costs = sorted(cost(x, v) for x in nums)
        if sum(costs[:m]) <= k:
            return v
    return 0

from typing import List


def solve(nums: List[int], k: int, m: int) -> int:
    top = 0
    limit = max(nums) + k
    while (1 << top) <= limit:
        top += 1

    def cost(x, target):
        y = x
        for c in range(top - 1, -1, -1):
            if (target >> c) & 1 and not (y >> c) & 1:
                y = ((y >> c) | 1) << c
        return y - x

    ans = 0
    for b in range(top - 1, -1, -1):
        target = ans | (1 << b)
        costs = sorted(cost(x, target) for x in nums)
        if sum(costs[:m]) <= k:
            ans = target
    return ans

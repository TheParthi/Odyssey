from typing import List


def solve(nums: List[int], d: int) -> int:
    MOD = 1000000007
    total = sum(nums)
    if total < d or (total - d) % 2 == 1:
        return 0
    target = (total - d) // 2
    ways = [0] * (target + 1)
    ways[0] = 1
    for x in nums:
        for t in range(target, x - 1, -1):
            ways[t] = (ways[t] + ways[t - x]) % MOD
    return ways[target]

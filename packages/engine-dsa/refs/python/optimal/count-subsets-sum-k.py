from typing import List


def solve(nums: List[int], k: int) -> int:
    MOD = 1000000007
    ways = [0] * (k + 1)
    ways[0] = 1
    for x in nums:
        for t in range(k, x - 1, -1):
            ways[t] = (ways[t] + ways[t - x]) % MOD
    return ways[k]

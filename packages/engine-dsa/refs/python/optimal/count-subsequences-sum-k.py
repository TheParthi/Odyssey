from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    ways = [0] * (k + 1)
    ways[0] = 1
    for x in nums:
        for s in range(k, x - 1, -1):
            ways[s] += ways[s - x]
    return ways[k]

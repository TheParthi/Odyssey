from typing import Any, List, Optional

def solve(nums: List[int], k: int) -> int:
    MOD = 1000000007
    best = 0
    for start in range(len(nums) - k + 1):
        count = {}
        for i in range(start, start + k):
            count[nums[i]] = count.get(nums[i], 0) + 1
        score = 0
        for x, c in count.items():
            score = (score + (x ** c) % MOD) % MOD
        if score > best:
            best = score
    return best

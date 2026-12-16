from typing import Any, List, Optional


def solve(nums: List[int]) -> int:
    n = len(nums)
    count = 0
    for a in range(n):
        for b in range(a + 1, n):
            for c in range(b + 1, n):
                for d in range(c + 1, n):
                    for e in range(d + 1, n):
                        pick = [nums[a], nums[b], nums[c], nums[d], nums[e]]
                        mid = pick[2]
                        mid_count = pick.count(mid)
                        rival = any(y != mid and pick.count(y) >= mid_count for y in pick)
                        if not rival:
                            count += 1
    return count % 1000000007

from typing import Any, List, Optional

def solve(nums: List[int]) -> int:
    top = max(nums)
    points = [0] * (top + 1)
    for x in nums:
        points[x] += x
    prev = cur = 0
    for v in range(1, top + 1):
        nxt = max(cur, prev + points[v])
        prev, cur = cur, nxt
    return cur

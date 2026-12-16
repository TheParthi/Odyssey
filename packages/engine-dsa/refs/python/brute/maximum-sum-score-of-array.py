from typing import List


def solve(nums: List[int]) -> int:
    best = None
    n = len(nums)
    for i in range(n):
        front = sum(nums[:i + 1])
        back = sum(nums[i:])
        cand = max(front, back)
        best = cand if best is None else max(best, cand)
    return best

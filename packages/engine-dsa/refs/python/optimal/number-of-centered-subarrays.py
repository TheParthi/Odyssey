from typing import List


def solve(nums: List[int]) -> int:
    count = 0
    n = len(nums)
    for l in range(n):
        seen = set()
        s = 0
        for r in range(l, n):
            s += nums[r]
            seen.add(nums[r])
            if s in seen:
                count += 1
    return count

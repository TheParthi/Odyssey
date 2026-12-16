from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    for v in range(n):
        found = False
        for x in nums:
            if x == v:
                found = True
                break
        if not found:
            return v
    return n

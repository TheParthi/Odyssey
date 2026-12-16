from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    seen = [0] * (n + 1)
    for x in nums:
        seen[x] += 1
    repeating = missing = -1
    for v in range(1, n + 1):
        if seen[v] == 2:
            repeating = v
        elif seen[v] == 0:
            missing = v
    return [repeating, missing]

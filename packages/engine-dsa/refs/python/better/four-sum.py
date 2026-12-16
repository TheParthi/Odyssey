from typing import List


def solve(nums: List[int], target: int) -> List[List[int]]:
    seen = set()
    out = []
    n = len(nums)
    for a in range(n):
        for b in range(a + 1, n):
            between = set()
            for d in range(b + 1, n):
                need = target - nums[a] - nums[b] - nums[d]
                if need in between:
                    quad = sorted((nums[a], nums[b], need, nums[d]))
                    key = tuple(quad)
                    if key not in seen:
                        seen.add(key)
                        out.append(quad)
                between.add(nums[d])
    return out

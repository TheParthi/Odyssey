from typing import List


def solve(nums: List[int], target: int) -> List[List[int]]:
    seen = set()
    out = []
    n = len(nums)
    for a in range(n):
        for b in range(a + 1, n):
            for c in range(b + 1, n):
                for d in range(c + 1, n):
                    if nums[a] + nums[b] + nums[c] + nums[d] == target:
                        quad = sorted((nums[a], nums[b], nums[c], nums[d]))
                        key = tuple(quad)
                        if key not in seen:
                            seen.add(key)
                            out.append(quad)
    return out

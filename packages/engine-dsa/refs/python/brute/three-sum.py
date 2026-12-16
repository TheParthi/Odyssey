from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    seen = set()
    out = []
    n = len(nums)
    for i in range(n):
        for j in range(i + 1, n):
            for k in range(j + 1, n):
                if nums[i] + nums[j] + nums[k] == 0:
                    tri = tuple(sorted((nums[i], nums[j], nums[k])))
                    if tri not in seen:
                        seen.add(tri)
                        out.append(list(tri))
    return out

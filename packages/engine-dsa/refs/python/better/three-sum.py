from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    seen = set()
    out = []
    for i in range(len(nums)):
        between = set()
        for j in range(i + 1, len(nums)):
            third = -nums[i] - nums[j]
            if third in between:
                tri = tuple(sorted((nums[i], nums[j], third)))
                if tri not in seen:
                    seen.add(tri)
                    out.append(list(tri))
            between.add(nums[j])
    return out

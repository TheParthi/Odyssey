from typing import List


def solve(nums: List[int]) -> List[int]:
    count = {}
    res = []
    need = len(nums) // 3 + 1
    for x in nums:
        count[x] = count.get(x, 0) + 1
        if count[x] == need:
            res.append(x)
    return sorted(res)

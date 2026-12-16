from typing import List


def solve(nums: List[int]) -> List[int]:
    res = []
    for x in nums:
        if x in res:
            continue
        count = 0
        for y in nums:
            if y == x:
                count += 1
        if count > len(nums) // 3:
            res.append(x)
    return sorted(res)

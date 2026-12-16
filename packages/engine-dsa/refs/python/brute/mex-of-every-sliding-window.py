from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    res = []
    for i in range(len(nums) - k + 1):
        seen = set(nums[i:i + k])
        mex = 0
        while mex in seen:
            mex += 1
        res.append(mex)
    return res

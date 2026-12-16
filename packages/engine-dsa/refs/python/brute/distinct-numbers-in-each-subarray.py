from typing import List


def solve(nums: List[int], k: int) -> List[int]:
    ans: List[int] = []
    i = 0
    while i + k <= len(nums):
        ans.append(len(set(nums[i:i + k])))
        i += 1
    return ans

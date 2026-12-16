from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    count = 0
    for i in range(n):
        for j in range(n):
            for k in range(n):
                if i == j or j == k or i == k:
                    continue
                s = nums[i] + nums[j] + nums[k]
                hits = (s % nums[i] == 0) + (s % nums[j] == 0) + (s % nums[k] == 0)
                if hits == 1:
                    count += 1
    return count

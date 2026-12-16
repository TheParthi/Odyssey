from typing import List


def solve(nums: List[int]) -> List[List[int]]:
    n = len(nums)
    done = [False] * n
    out = []
    for i in range(n):
        if done[i]:
            continue
        count = 0
        for j in range(i, n):
            if nums[j] == nums[i]:
                done[j] = True
                count += 1
        out.append([nums[i], count])
    return out

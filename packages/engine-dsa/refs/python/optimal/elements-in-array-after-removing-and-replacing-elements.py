from typing import List


def solve(nums: List[int], queries: List[List[int]]) -> List[int]:
    n = len(nums)
    ans = []
    for time, index in queries:
        t = time % (2 * n)
        if t < n and index < n - t:
            ans.append(nums[t + index])
        elif t >= n and index < t - n:
            ans.append(nums[index])
        else:
            ans.append(-1)
    return ans

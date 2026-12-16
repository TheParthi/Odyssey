from typing import List


def solve(nums: List[int], costs: List[int]) -> int:
    n = len(nums)
    up = [-1] * n
    down = [-1] * n
    tall, low = [], []
    for i in range(n - 1, -1, -1):
        while tall and nums[tall[-1]] < nums[i]:
            tall.pop()
        if tall:
            up[i] = tall[-1]
        tall.append(i)
        while low and nums[low[-1]] >= nums[i]:
            low.pop()
        if low:
            down[i] = low[-1]
        low.append(i)
    best = [float("inf")] * n
    best[0] = 0
    for i in range(n):
        if up[i] != -1:
            best[up[i]] = min(best[up[i]], best[i] + costs[up[i]])
        if down[i] != -1:
            best[down[i]] = min(best[down[i]], best[i] + costs[down[i]])
    return best[n - 1]

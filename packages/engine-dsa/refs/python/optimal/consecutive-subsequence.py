from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    f = [0] * n
    best = {}
    start = 0
    for i in range(n - 1, -1, -1):
        f[i] = 1 + best.get(nums[i] + 1, 0)
        best[nums[i]] = max(best.get(nums[i], 0), f[i])
        if f[i] >= f[start]:
            start = i
    picked = [start + 1]
    cur = start
    for j in range(start + 1, n):
        if nums[j] == nums[cur] + 1 and f[j] == f[cur] - 1:
            picked.append(j + 1)
            cur = j
    return picked

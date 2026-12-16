from typing import List


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    f = [1] * n
    for i in range(n - 1, -1, -1):
        for j in range(i + 1, n):
            if nums[j] == nums[i] + 1 and f[j] + 1 > f[i]:
                f[i] = f[j] + 1
    start = 0
    for i in range(1, n):
        if f[i] > f[start]:
            start = i
    picked = [start + 1]
    cur = start
    for j in range(start + 1, n):
        if nums[j] == nums[cur] + 1 and f[j] == f[cur] - 1:
            picked.append(j + 1)
            cur = j
    return picked

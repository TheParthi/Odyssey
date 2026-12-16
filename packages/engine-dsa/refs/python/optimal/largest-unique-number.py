from typing import List


def solve(nums: List[int]) -> int:
    top = max(nums)
    cnt = [0] * (top + 1)
    for x in nums:
        cnt[x] += 1
    for v in range(top, -1, -1):
        if cnt[v] == 1:
            return v
    return -1

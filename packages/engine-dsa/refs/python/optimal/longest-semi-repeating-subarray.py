from typing import List


def solve(nums: List[int], k: int) -> int:
    count = {}
    rep = left = best = 0
    for right, x in enumerate(nums):
        c = count.get(x, 0) + 1
        count[x] = c
        if c == 2:
            rep += 1
        while rep > k:
            out = count[nums[left]] - 1
            count[nums[left]] = out
            if out == 1:
                rep -= 1
            left += 1
        best = max(best, right - left + 1)
    return best

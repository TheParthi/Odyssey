from typing import List


def solve(nums: List[int], badNumbers: List[int]) -> int:
    bad = set(badNumbers)
    count = {}
    left = best = 0
    for right, x in enumerate(nums):
        if x in bad:
            count[x] = count.get(x, 0) + 1
        while len(count) == len(bad):
            y = nums[left]
            if y in bad:
                count[y] -= 1
                if count[y] == 0:
                    del count[y]
            left += 1
        best = max(best, right - left + 1)
    return best

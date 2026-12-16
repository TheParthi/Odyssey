from typing import List


def solve(nums: List[int]) -> int:
    n = len(nums)
    count = 0
    for l in range(n):
        for r in range(l, n):
            total = 0
            for k in range(l, r + 1):
                total += nums[k]
            found = False
            for k in range(l, r + 1):
                if nums[k] == total:
                    found = True
            if found:
                count += 1
    return count

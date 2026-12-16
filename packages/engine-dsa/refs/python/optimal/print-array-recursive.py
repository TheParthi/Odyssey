from typing import List


def solve(nums: List[int]) -> str:
    parts = []

    def go(i):
        if i == len(nums):
            return
        parts.append(str(nums[i]))
        go(i + 1)

    go(0)
    return ' '.join(parts)

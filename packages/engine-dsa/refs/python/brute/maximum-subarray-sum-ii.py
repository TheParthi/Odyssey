from typing import List


def solve(nums: List[int], a: int, b: int) -> int:
    best = None
    for i in range(len(nums)):
        total = 0
        j = i
        while j < len(nums) and j - i + 1 <= b:
            total += nums[j]
            if j - i + 1 >= a and (best is None or total > best):
                best = total
            j += 1
    return best

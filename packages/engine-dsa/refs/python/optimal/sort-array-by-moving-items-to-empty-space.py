from typing import List


def _cycle_cost(nums, s):
    n = len(nums)
    seen = [False] * n
    total = 0
    for i in range(n):
        if seen[i] or nums[i] == (i + s) % n:
            continue
        length = 0
        has_hole = False
        k = i
        while not seen[k]:
            seen[k] = True
            has_hole = has_hole or nums[k] == 0
            length += 1
            k = (nums[k] - s + n) % n
        total += length - 1 if has_hole else length + 1
    return total


def solve(nums: List[int]) -> int:
    return min(_cycle_cost(nums, 0), _cycle_cost(nums, 1))

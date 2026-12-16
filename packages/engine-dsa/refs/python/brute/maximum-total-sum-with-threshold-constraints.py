from typing import List


def solve(nums: List[int], threshold: List[int]) -> int:
    used = [False] * len(nums)
    total = 0
    step = 1
    while True:
        pick = -1
        for i in range(len(nums)):
            if not used[i] and threshold[i] <= step and (pick == -1 or nums[i] > nums[pick]):
                pick = i
        if pick == -1:
            return total
        used[pick] = True
        total += nums[pick]
        step += 1

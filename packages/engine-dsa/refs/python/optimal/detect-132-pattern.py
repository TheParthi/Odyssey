from typing import List


def solve(nums: List[int]) -> bool:
    stack = []
    third = None
    for i in range(len(nums) - 1, -1, -1):
        if third is not None and nums[i] < third:
            return True
        while stack and stack[-1] < nums[i]:
            third = stack.pop()
        stack.append(nums[i])
    return False

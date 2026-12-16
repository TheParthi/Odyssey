from typing import Any, List, Optional


def solve(nums: List[int]) -> List[int]:
    n = len(nums)
    left = [-1] * n
    right = [n] * n
    stack = []
    for i in range(n):
        while stack and nums[stack[-1]] < nums[i]:
            right[stack.pop()] = i
        if stack:
            left[i] = stack[-1]
        stack.append(i)
    return [right[i] - left[i] - 1 for i in range(n)]
